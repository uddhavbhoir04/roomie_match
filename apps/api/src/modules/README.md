# Modules

Each business domain lives in its own folder (modular monolith):

```
modules/<domain>/
  <domain>.routes.ts      # Express router (mounted in src/routes/index.ts)
  <domain>.controller.ts  # HTTP in/out only
  <domain>.service.ts     # business logic, transactions
  <domain>.model.ts       # Sequelize model(s)
  <domain>.validator.ts   # zod schemas
```

The top-level `models/`, `controllers/`, `services/` and `validators/` folders are reserved for
cross-cutting code shared by several modules (e.g. model associations in `models/index.ts`).

Phase 1 ships only the `health` module. Planned: `auth`, `users`, `profiles`, `lifestyle`,
`locations`, `discovery`, `likes`, `matches`, `chat`, `verification`, `meetings`, `listings`,
`reports`, `billing`.

Testing Credentials
- Email: rm-test.main@example.com
- Password: TestPassword123