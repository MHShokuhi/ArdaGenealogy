# Security policy

## Supported versions

The project is a static site with no server runtime. The latest release and the
`main` branch are supported.

## Reporting a vulnerability

Please do **not** open a public issue for a security problem.

Use GitHub's private vulnerability reporting:
<https://github.com/MHShokuhi/ArdaGenealogy/security/advisories/new>. This is
the only reporting channel; there is no separate security email.
Include:

- what you found and where,
- steps to reproduce,
- the impact you think it has,
- a suggested fix if you have one.

You can expect an acknowledgement within a week. Once a fix is released, we are
happy to credit you in the advisory.

## Scope notes

The app renders data from static JSON. User input is never sent to a server.
Relevant classes of issues include HTML injection through data files, unsafe
external links, dependency vulnerabilities and deployment misconfiguration.
