Running tests and generating coverage

- Run tests once (CI / non-interactive):
  - npm test

- Generate coverage (LCOV + text):
  - npm run coverage
  - Output lcov: coverage/lcov.info

- CI uploads lcov as an artifact called `coverage-lcov` so you can download it from the workflow run.

Notes
- The CI workflow includes an optional Codecov upload step. To enable it, add a `CODECOV_TOKEN` secret in your repository settings; the CI step only runs if that secret is present.
- If you want coverage badges added to the README after you enable Codecov, I can add a badge pointing to your Codecov project.
- The coverage command uses `c8` and `vitest run` (no watch mode).