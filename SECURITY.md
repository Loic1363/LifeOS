# Security policy

## Supported versions

Only the [latest release](https://github.com/Loic1363/LifeOS/releases/latest) receives security fixes. Older versions are not patched: update to the latest release first, from Settings or with the [Raspberry Pi guide](docs/operations/raspberry-pi.md).

## Reporting a vulnerability

Report a vulnerability privately, through GitHub's private vulnerability reporting:

1. Open the repository's **Security** tab.
2. Choose **Report a vulnerability**, or go straight to [the reporting form](https://github.com/Loic1363/LifeOS/security/advisories/new).

Never report a vulnerability in a public issue, a pull request or a discussion.

## What to include

- The version of LifeOS, as shown in Settings under About, or the commit.
- The part concerned: the API, the web app, the updater, the container images or the release workflow.
- What an attacker can do, and from where on the network.
- The steps to reproduce it, with a proof of concept if you have one.
- Any fix or mitigation you suggest.

## What to expect

LifeOS has one maintainer, who works on it on a best-effort basis. Your report will be acknowledged, then assessed and, when confirmed, fixed in a release, as time allows; there is no guaranteed timeline. You will be kept informed in the private report, and credited in the advisory unless you ask not to be.

## Scope

LifeOS is built for one home on a private network and has no user accounts. The supported deployment is a Raspberry Pi reachable only from that network, including through a VPN.

In scope: a vulnerability that can be used from the private network, or through data that LifeOS receives from the services it calls.

Out of scope: an issue that only exists when LifeOS is exposed to the internet, for example the absence of user accounts or of a login in front of the app. Exposing LifeOS to the internet is unsupported; see the warning at the top of the [README](README.md).
