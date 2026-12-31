---
scroll: run
---

# Signed requests

Some APIs want proof with every request: a signature made from the request and a secret you share.
Webhooks work like this, and so do many partner APIs and AWS. tflw signs for you.

## Say how to sign {#writing-a-scheme}

Describe the signature once, in your config: what gets signed, and which header carries it. The secret
comes from outside.

```tflw-config fragment
require env STRIPE_WEBHOOK_SECRET

signer stripe hmac sha256 hex secret env(STRIPE_WEBHOOK_SECRET)
  signs "{timestamp}.{body}"
  header "Stripe-Signature" is "t={timestamp},v1={signature}"
```

## Sign a request

Add `sign with` and the signer's name under the request.

```tflw
test "a paid invoice is received"
  api POST /webhooks/stripe body { id: "evt_1", type: "invoice.paid" }
    sign with stripe
  expect status equals 200
```

## Check that a bad signature is refused {#testing-that-the-server-refuses-a-bad-signature}

This is the test that matters for a webhook. Sign with a wrong secret, at an old time, or change the
body after signing.

```tflw
test "a wrong key is refused"
  api POST /webhooks/stripe body { id: "evt_1" }
    sign with stripe secret "not-the-secret"
  expect status equals 400

test "a body changed after signing is refused"
  api POST /webhooks/stripe body { amount: 100 }
    sign with stripe then body { amount: 1 }
  expect status equals 400

test "no signature at all is refused"
  api POST /webhooks/stripe body { id: "evt_1" }
  expect status equals 400
```

## Sign everything in a test {#signing-every-request-of-a-session}

A session can sign every request of the tests that use it.

```tflw-config fragment
require env STRIPE_WEBHOOK_SECRET

signer stripe hmac sha256 hex secret env(STRIPE_WEBHOOK_SECRET)
  signs "{timestamp}.{body}"
  header "Stripe-Signature" is "t={timestamp},v1={signature}"

session partner signed with stripe
  header "X-Partner" is "acme"
```

```tflw
test "a partner's event is received" as partner
  api POST /webhooks/stripe body { id: "evt_2" }
  expect status equals 200
```

## When you need more

### What you can put in a signature

`hmac` takes a hash (`sha1`, `sha256` or `sha512`), how the signature is written (`hex` or `base64`) and
the secret. In the lines under it you can use:

| Placeholder | In | Is |
| --- | --- | --- |
| `{body}` | `signs` | the body, exactly as it is sent |
| `{body sha256}` | `signs` | the SHA-256 hash of the body, in hex |
| `{method}` | `signs` | the method in capitals, such as `POST` |
| `{path}` | `signs` | the path, such as `/webhooks/stripe` |
| `{query}` | `signs` | what comes after the `?` |
| `{timestamp}` | `signs`, `header` | the time, in seconds since 1970 |
| `{signature}` | `header` | the signature |

These are not your test's values. A placeholder that doesn't exist, `{signature}` inside `signs`, or no
header with `{signature}` is error `TF087`, and `tflw check` finds it before anything is sent.

### GitHub, Slack and others

tflw has no ready-made signers, so a change at one of these companies can't change your tests without
you knowing. Copy the one you need:

```tflw-config fragment
require env GITHUB_WEBHOOK_SECRET, SLACK_SIGNING_SECRET, ACME_SECRET

signer github hmac sha256 hex secret env(GITHUB_WEBHOOK_SECRET)
  signs "{body}"
  header "X-Hub-Signature-256" is "sha256={signature}"

signer slack hmac sha256 hex secret env(SLACK_SIGNING_SECRET)
  signs "v0:{timestamp}:{body}"
  header "X-Slack-Request-Timestamp" is "{timestamp}"
  header "X-Slack-Signature" is "v0={signature}"

signer acme hmac sha256 base64 secret env(ACME_SECRET)
  signs "{method}\n{path}\n{timestamp}\n{body sha256}"
  header "X-Timestamp" is "{timestamp}"
  header "X-Signature" is "{signature}"
```

### AWS {#aws-signature-version-4}

For anything behind AWS IAM: API Gateway, Lambda function URLs, S3 or OpenSearch. tflw does Signature
Version 4 itself, without the AWS SDK.

```tflw-config fragment
require env AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_SESSION_TOKEN

signer aws sigv4 region "eu-west-1" service "execute-api" key env(AWS_ACCESS_KEY_ID) secret env(AWS_SECRET_ACCESS_KEY) token env(AWS_SESSION_TOKEN)
```

```tflw
test "the orders API behind IAM answers"
  api GET /prod/orders
    sign with aws
  expect status equals 200
```

- Keep `region`, `service`, `key` and `secret` in that order. `token` is only for temporary keys.
- It signs `host`, `content-type` if there is one, and every `x-amz-*` header.
- It adds `x-amz-date`, and `x-amz-security-token` when there is a `token`. For `service "s3"` it also
  sends `x-amz-content-sha256`, which S3 asks for.

### An old signature sent again

`at` signs as if it were another time, counted from the moment the request is signed:

```tflw
test "the webhook refuses a replayed timestamp"
  api POST /webhooks/stripe body { id: "evt_1" }
    sign with stripe at now - 10 minutes
  expect status equals 400
```

`then body` signs the step's own body and sends the other one. A `sign with` on a step replaces the
session's signature, so one step in a signed test can send a bad one.

### The time in a signature {#the-clock}

- It is the clock of the run, the same as `now`. With `--now` you can fix it, and get the same signature
  again.
- It moves on during the run. A request twenty minutes into a run is signed with that time, so a server
  that allows five minutes accepts it.
- When a request is sent again, after a `Retry-After` or after signing in again, it gets a new signature.

### What exactly is signed

The bytes that are sent, whether the body is JSON, a form, a text or files. tflw writes the body once,
signs that and sends that.

The secret never shows up in a report. The signature does, because you need it to find out why one was
refused.
