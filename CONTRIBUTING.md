# Contributing to LifeOS

Thank you for your interest in LifeOS. Everyone taking part is expected to follow the [code of conduct](CODE_OF_CONDUCT.md).

## How contributions work

- **Issues are welcome**: bug reports and ideas alike.
- **Pull requests are accepted only after the change was discussed and agreed in an issue.** A pull request without an agreed issue is closed, however good it is.
- LifeOS has one maintainer, who answers on a best-effort basis. There is no guaranteed timeline for an answer, a review or a release.

Security problems never go in an issue: follow the [security policy](SECURITY.md).

## Reporting a bug

Open a [new issue](https://github.com/Loic1363/LifeOS/issues/new/choose) and choose **Bug report**. The form asks for the version of LifeOS (Settings, under About), what happened, what you expected and the steps to reproduce it. Screenshots are optional but often help. Use fictional data in them, never your own health data.

## Proposing an idea

Open a [new issue](https://github.com/Loic1363/LifeOS/issues/new/choose) and choose **Idea**. Describe the need first, then your proposal and the alternatives you considered. An idea can be declined when it does not fit a dashboard for one home on a private network.

## Making an agreed pull request

### Setup

Follow [docs/development.md](docs/development.md): the prerequisites, the setup of `.env`, `npm install`, the database and the demo data. Never commit `.env`.

### The checks

Run these five checks before opening the pull request. The CI workflow runs the same checks on every pull request, and `main` refuses a merge until they pass.

```sh
npm run build
npm run lint
npm run format:check
npm run test
npm run test:integration
```

`npm run test:integration` needs the database services (`npm run db:up`).

### Rules of the code

The full rules are in [docs/architecture.md](docs/architecture.md). In short:

- **Layers.** The API is built in layers: domain, application, infrastructure, interface. The web app has five: style, ui, data, features, app. A layer only depends on the layers below it, and `npm run lint` checks the boundaries.
- **Design tokens.** Every colour, font and size comes from the style layer (`apps/web/src/style`). Components never hardcode them.
- **Tests.** Every public behaviour has a test.
- **No comments in code.** Names and structure explain the code.
- **English only**, in the product and in the repository.
- **One change per pull request.** Keep unrelated fixes, refactors or formatting for their own issue.

### The pull request

Fill in the pull request template: the linked issue, what changed, the checks you ran and, for a change to the interface, screenshots on a wide and a narrow screen, taken on the demo data.

## Licence

LifeOS is licensed under the [GNU General Public License v3.0 or later](LICENSE). By contributing, you agree that your contribution is licensed under the same licence.
