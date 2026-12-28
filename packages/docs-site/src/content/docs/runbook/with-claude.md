# Working with Claude

Claude Code, or another assistant that can run commands, can set tflw up in your project and write
tests with you. tflw is too new for it to know the syntax, but the installed tool prints its own
documentation and checks what was written, and that is enough to work from.

## Start with this prompt

Open the assistant in your project and paste this:

```text
Set up tflw in this project and write its first real test.

tflw is a small language for API, browser, load and security
tests. It is not on npm, so do not run "npm install tflw". Read
https://deepak-tuteja.github.io/tflw/llms.txt first: it says how
to install it and how to look up its syntax.

1. Find out how my service starts and at which address. If the
   project does not say, ask me.
2. Install tflw and point tflw.config at my service.
3. Choose one thing this service must never get wrong and write a
   test of it. Check the result, not only the status code.
4. Run "npx tflw check", then the test. Tell me what it proves,
   and what it would miss.

Ask me before a load test, a security scan, or any run against an
address that is not this machine. If a test fails because the
service is wrong, tell me; do not loosen the test. Keep passwords
and tokens out of the test files.
```

[`llms.txt`](https://deepak-tuteja.github.io/tflw/llms.txt) is a short page written for assistants:
what tflw is, how to install it, and where to look things up.

## In a project that already uses tflw

No setup is needed. Say what you want tested, and name the tool:

```text
Add a tflw test that a cancelled booking frees the room for
somebody else.
```

The assistant can read the page for the job with `npx tflw docs`, write the test, and correct it with
`npx tflw check`, which runs nothing and says what to write instead.

If you use tflw often, put the rules you care about in the project's `CLAUDE.md`, or in the file your
assistant reads:

```text
Tests are written in tflw. Read `npx tflw docs <topic>` before
writing one, and finish with `npx tflw check`. Ask before a load
test, a security scan, or a run against anything but this machine.
Never loosen a check, add a retry or skip a test to make a run
pass: say what is wrong.
```

## Before you trust the result

- **Read what it checks.** A test that looks only at the status code passes on a wrong answer.
- **See it fail once.** Break the thing it is about, or ask the assistant to do that in a copy, and
  run the test again.
- **Look at any check that changed.** If a red test turned green, was it the product that was fixed,
  or the test that was loosened?
- **Load tests and scans need your word.** An assistant may start one against whatever address
  `tflw.config` names. [`allow hosts`](/guide/config) limits the addresses a run may reach.

## Where to read next

- [Installing tflw](/runbook/install), and [setting up a project](/runbook/project).
- [Writing your first test](/guide/first-test), the page the assistant reads first.
