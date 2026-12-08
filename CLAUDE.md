# slotify-api — guide d'architecture pour les agents IA

API REST en **Effect v4** (`effect@4`, `@effect/platform-node`) avec **Drizzle 1.0** (`drizzle-orm/effect-postgres`) sur Postgres, organisée en **architecture hexagonale** (ports & adapters), un dossier par module métier. Node 24 exécute le TypeScript directement (aucun build). Les commentaires et messages du code sont en français, les identifiants en anglais.

Avant d'écrire du code, lis un module existant de bout en bout (`src/businesses/` pour un CRUD, `src/auth/` + `src/users/` pour l'auth) et **copie ses patterns**. Ne réinvente pas une structure.

## Commandes

Gestionnaire de paquets : **pnpm** (npm est refusé par `devEngines`). Outils via **mise** (`mise.toml`).

```bash
mise run dev                          # docker compose up, pnpm dev (watch, lit .env), puis compose down
mise run generate --name <nom>        # = pnpm db:generate : génère une migration SQL dans ./drizzle
mise run migrate                      # = compose up + pnpm db:migrate : applique les migrations
mise run studio                       # = pnpm db:studio : Drizzle Studio
pnpm test                             # vitest (tests de use cases avec adapters en mémoire)
pnpm typecheck                        # effect-tsgo tsc --noEmit
pnpm lint                             # oxlint (no-cycle, filename-case, consistent-type-imports, no-explicit-any, no-console, eqeqeq)
pnpm format                           # oxfmt src   (format:check pour vérifier)
```

Avant de considérer une tâche finie : `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test` doivent passer.
Configuration (`.env`, lue par `AppConfig`) : `PORT` (défaut 3000), `DATABASE_URL`, `JWT_SECRET` (32 caractères minimum).

## Structure

```
src/
  main.ts                 # point d'entrée : Layer.launch(AppLayer)
  migrate.ts              # applique les migrations Drizzle
  app.layer.ts            # composition finale : routes, doc Scalar, serveur HTTP, base, config
  _shared/                # transverse, sans logique métier
    config/app.config.ts        # AppConfig (port, databaseUrl et jwtSecret en Redacted)
    database/                   # Database (service), DatabaseLive, sql.errors.ts (isUniqueViolation)
    http/api.ts                 # Api : HttpApi racine, assemble les groupes + badges Scalar
  <module>/               # auth, users, businesses (un module = un sous-domaine métier)
    domain/                     # <nom>.entity.ts, <nom>.errors.ts (aucune dépendance technique)
    application/
      ports/                    # interfaces (Context.Service) que l'infra doit implémenter
      use-cases/                # un fichier par cas d'usage : <verbe>-<nom>.use-case.ts
      services/                 # (optionnel) <nom>.service.ts : ce que le module expose aux autres modules
    infrastructure/             # adapters : tout ce qui touche au monde extérieur
      database/                 # <nom>.table.ts + drizzle-<nom>.repository.ts
      http/                     # <module>.api.ts (contrat), <module>.handlers.ts (branchement)
        dtos/requests/          # <verbe>-<nom>.dto.ts (payloads)
        dtos/responses/         # get-<nom>.dto.ts (réponses)
      security/                 # ex. hacheur Argon2, service JWT
    <module>.layer.ts           # composition du module : <Module>PortsLive + <Module>Live
    <module>.test.ts            # tests des use cases avec adapters en mémoire
```

## Règle de dépendance (hexagonale)

Les flèches vont toujours vers l'intérieur :

```
infrastructure  →  application  →  domain
```

- `domain/` n'importe que `effect` (Schema) et le domain d'autres modules si une entité en référence une autre (ex. `ownerId: UserId`).
- `application/` (use cases + ports) importe le domain et les ports. **Jamais** Drizzle, HTTP, les DTOs, `@node-rs/argon2`, `jose`, ni rien de `infrastructure/`.
- `infrastructure/` implémente les ports et expose l'HTTP. C'est le seul endroit qui connaît Drizzle, HTTP, Argon2, jose.
- Un module ne dépend d'un autre qu'à travers son **domain**, ses **ports** ou son **service de module** (ex. `auth` utilise le port `UserRepository` de `users`). Pas d'import des tables ou adapters d'un autre module, sauf pour la composition (`*.layer.ts`).
- Pas de cycles d'import (`import/no-cycle`).

Changer d'ORM ou de BDD = ne réécrire que `infrastructure/database/` et le layer. Si tu dois toucher `domain/` ou `application/` pour ça, la frontière est mal placée.

## Conventions de code

- Imports internes via l'alias **`#src/...` avec l'extension `.ts`** : `import { Business } from "#src/businesses/domain/business.entity.ts"`. Jamais de chemins relatifs.
- Imports de types : `import type { X }` / `type X` inline. Dans les ports, `Effect` et `Option` ne servent que de types → `import { Context, type Effect } from "effect"`.
- Noms de fichiers en **kebab-case** avec suffixes : `*.entity.ts`, `*.errors.ts`, `*.repository.ts` (port) / `drizzle-*.repository.ts` (adapter), `*.use-case.ts`, `*.dto.ts`, `*.api.ts`, `*.handlers.ts`, `*.layer.ts`, `*.table.ts`, `*.test.ts`.
- Pas de `any`, pas de `console.*` (utiliser `Effect.log*`), `===` uniquement.
- Services : `class X extends Context.Service<X, Shape>()("<module>/X") {}`.
- Fonctions Effect : `Effect.fn("nomDuSpan")(function* (...) { ... })` pour les use cases, méthodes d'adapter et handlers (span de tracing). `Effect.gen` pour les blocs sans paramètres (construction de layers, de groupes de handlers).
- Échouer dans un générateur : `return yield* new XError({...})` (une `TaggedError` est déjà un Effect qui échoue ; le `return` garde le narrowing TypeScript).
- Secrets (mots de passe, hash, `DATABASE_URL`, `JWT_SECRET`) : toujours `Redacted`. Ne jamais les logger ni les renvoyer.
- Commentaires : seulement le _pourquoi_ non évident, en français, une ligne.

## Domain

`domain/<nom>.entity.ts` : une `Schema.Class` par entité, identifiants brandés, types d'entrée dérivés de l'entité.

```ts
export const BusinessId = Schema.String.check(Schema.isUUID()).pipe(Schema.brand("BusinessId"));
export type BusinessId = typeof BusinessId.Type;

export class Business extends Schema.Class<Business>("Business")({
  id: BusinessId,
  name: Schema.String.check(Schema.isMinLength(1), Schema.isMaxLength(255)),
  createdAt: Schema.DateTimeUtc,
  updatedAt: Schema.DateTimeUtc,
}) {}

export type CreateBusiness = Omit<Business, "id" | "createdAt" | "updatedAt">;
```

- Les identifiants sont des **types brandés** (`UserId`, `BusinessId`) : on ne mélange pas deux UUID.
- La validation (longueurs, regex) vit dans les champs de l'entité. Les DTOs la réutilisent (`Business.fields.name`), ils ne la redéfinissent jamais.
- Le client ne fournit jamais `id`, `role`, `createdAt`, `updatedAt` ni un identifiant d'acteur.
- Dates : `Schema.DateTimeUtc` côté domain ; l'adapter convertit avec `DateTime.fromDateUnsafe(row.createdAt)`.

Erreurs métier dans `domain/<nom>.errors.ts` : le statut HTTP est porté par l'erreur, c'est ce qui la mappe dans le contrat HTTP.

```ts
export class BusinessNotFoundError extends Schema.TaggedError<BusinessNotFoundError>()(
  "BusinessNotFoundError",
  { message: Schema.String },
  { httpApiStatus: 404 },
) {}
```

Convention : suffixe `Error`, tag identique au nom de classe, champ `message`. Statuts : 401 `UnauthorizedError`, 403 `ForbiddenError`, 404 `<X>NotFoundError`, 409 `<X>TakenError`.

## Application : ports, use cases, services

**Port** = un `Context.Service` dont la forme est une interface d'`Effect`, avec uniquement des types du domain.

```ts
export class BusinessRepository extends Context.Service<
  BusinessRepository,
  {
    readonly findAll: () => Effect.Effect<Business[]>;
    readonly create: (data: CreateBusiness) => Effect.Effect<Business, BusinessNameTakenError>;
    readonly update: (
      id: BusinessId,
      data: Partial<CreateBusiness>,
    ) => Effect.Effect<Business, BusinessNameTakenError | BusinessNotFoundError>;
  }
>()("businesses/BusinessRepository") {}
```

- Lecture par id : `Option` (`UserRepository.findById`), c'est le use case qui transforme l'absence en erreur.
- Écriture sur un id inexistant (`update`) : le port échoue avec `<X>NotFoundError` (l'`UPDATE ... RETURNING` ne renvoie aucune ligne).
- Le canal d'erreur ne contient que des **erreurs métier récupérables**. Les pannes techniques sont des défauts (voir Infrastructure).

**Use case** = une fonction par fichier `application/use-cases/<verbe>-<nom>.use-case.ts`, qui récupère ses ports par `yield*` :

```ts
export const updateBusiness = Effect.fn("updateBusiness")(function* (
  id: BusinessId,
  data: Partial<CreateBusiness>,
) {
  const businessRepository = yield* BusinessRepository;
  return yield* businessRepository.update(id, data);
});
```

- C'est ici que vivent les **règles métier**. Une règle d'autorisation qui dépend de la ressource (« l'owner ou un admin ») va dans le use case, avec l'acteur en paramètre explicite (`updateBusiness(actor, id, data)`) : le use case ne connaît ni HTTP ni `CurrentUser`. Une règle qui ne dépend que du rôle passe par le middleware `AdminAuth`.
- Réutiliser les use cases entre eux plutôt que de dupliquer une règle. Les dépendances de l'appelé s'ajoutent au `R` de l'appelant.
- Le type de retour d'un use case expose ses dépendances (`R`) et ses erreurs (`E`) : le compilateur sert de vérificateur.

**Service de module** = l'API publique d'un module pour les **autres** modules (ex. un `UserService` consommé par `businesses`). Les use cases restent les points d'entrée des routes du module lui-même.

- Un use case est une simple fonction : ses dépendances sont dans son `R`, c'est l'appelant qui les fournit. Un service est injectable : un contrat (`Context.Service`, dans `application/services/<nom>.service.ts`) dont l'implémentation est un **`static readonly layer = Layer.effect(...)`** dans la classe (convention Effect), qui capture ses dépendances **à la construction** (`yield* UserRepository` dans le layer). Ses méthodes ont donc `R = never` : le consommateur ne voit jamais le repo.

  ```ts
  export class UserService extends Context.Service<UserService, {
    readonly getById: (id: UserId) => Effect.Effect<User, UserNotFoundError>;
  }>()("users/UserService") {
    static readonly layer = Layer.effect(
      UserService,
      Effect.gen(function* () {
        const users = yield* UserRepository;
        return UserService.of({ getById: ... });
      }),
    );
  }
  ```

- Le `static layer` n'est permis que si l'implémentation n'utilise que des ports ou d'autres services (`application/`). Un adapter (Drizzle, jose, Argon2) reste un `Layer.effect` séparé dans `infrastructure/`, sinon le port importerait l'infra.
- Le service ne duplique pas la logique : il appelle les use cases du module. Il n'expose que les méthodes dont un autre module a réellement besoin.
- Pas de service préventif : à créer le jour où un autre module en a besoin. D'ici là, un use case peut réclamer directement le port d'un autre module.

## Infrastructure

### Base de données (adapter Drizzle)

- Table : `infrastructure/database/<nom>.table.ts`, `drizzle-orm/pg-core`, colonnes `snake_case` en base (`timestamp("created_at", ...)`). Exporter aussi `type XRow = typeof xTable.$inferSelect`. drizzle-kit lit directement le glob `./src/**/database/*.table.ts` : rien à réexporter.
- Dates en `timestamp(..., { withTimezone: true })`. `createdAt` : `.notNull().defaultNow()`. `updatedAt` : `.notNull().defaultNow().$onUpdate(() => new Date())` (mis à jour par Drizzle à chaque `update`, pas par Postgres).
- Contraintes d'unicité nommées et exportées en constante : `.unique(BUSINESSES_NAME_UNIQUE_CONSTRAINT)`.
- Adapter : `drizzle-<nom>.repository.ts` exporte `Drizzle<Nom>RepositoryLive = Layer.effect(Port, Effect.gen(...))`. Il récupère `Database` une fois, définit chaque méthode avec `Effect.fn("<Port>.<methode>")`, et retourne `Port.of({ ... })` (jamais `new Port(...)`).
- Une fonction `toX(row): X` convertit ligne → entité avec `new X({...})` et les `XId.make(...)`. Jamais d'objet littéral à la place d'une `Schema.Class`.
- **Erreurs** : les pannes SQL inattendues deviennent des défauts avec `Effect.orDie` (→ 500). Une erreur SQL qui a un sens métier est traduite en erreur du domain :

  ```ts
  .pipe(
    Effect.catchTag("EffectDrizzleQueryError", (error) =>
      isUniqueViolation(error, BUSINESSES_NAME_UNIQUE_CONSTRAINT)
        ? Effect.fail(new BusinessNameTakenError({ message: "Business name is already taken" }))
        : Effect.die(error),
    ),
  )
  ```

- `INSERT ... RETURNING` sans ligne : `Effect.die` (impossible). `UPDATE ... RETURNING` sans ligne : `<X>NotFoundError`.

### HTTP : DTOs

Les DTOs sont des `Schema.Class` construites à partir des champs de l'entité, pour garder une seule source de vérité :

```ts
// dtos/requests/create-business.dto.ts
export class CreateBusinessDto extends Schema.Class<CreateBusinessDto>("CreateBusinessDto")({
  name: Business.fields.name.annotate({ examples: ["Salon Jane"] }),
  description: Business.fields.description.annotate({ examples: ["Coiffure et barbier"] }),
}) {}

// dtos/requests/update-business.dto.ts : tous les champs du create, optionnels
export class UpdateBusinessDto extends Schema.Class<UpdateBusinessDto>("UpdateBusinessDto")(
  CreateBusinessDto.mapFields(Struct.map(Schema.optionalKey)).fields,
) {}

// dtos/responses/get-business.dto.ts : uniquement les champs exposés
export class GetBusinessDto extends Schema.Class<GetBusinessDto>("GetBusinessDto")({
  id: Business.fields.id,
  name: Business.fields.name,
}) {}
```

- `Schema.optionalKey` (et non `Schema.optional`) : avec `exactOptionalPropertyTypes`, il correspond à `Partial<CreateX>`.
- Les identifiants restent brandés dans les DTOs : au runtime c'est un string, et le décodage d'un param donne directement un `XId`.
- Un champ de classe TypeScript (`id: BusinessId;`) ne fait **pas** partie du schéma. Pour étendre : `Base.extend<Self>("Nom")({...})`.
- `Schema.Redacted(Password)` pour un mot de passe en entrée.

### HTTP : contrat (`<module>.api.ts`)

```ts
export class BusinessesApi extends HttpApiGroup.make("businesses")
  .add(
    HttpApiEndpoint.get("findAll", "/", {
      success: Schema.Array(GetBusinessDto),
    }).annotate(OpenApi.Summary, "Get all businesses"),
    HttpApiEndpoint.patch("update", "/:id", {
      params: { id: BusinessId },
      payload: UpdateBusinessDto,
      success: GetBusinessDto,
      error: [BusinessNameTakenError, BusinessNotFoundError],
    })
      .middleware(AdminAuth)
      .annotate(OpenApi.Summary, "Update a business"),
  )
  .prefix("/businesses") {}
```

- L'identifiant du groupe (`"businesses"`) est une clé de code (minuscule) : il doit correspondre à `HttpApiBuilder.group(Api, "businesses", ...)` et sert aux `operationId` (`businesses.update`) utilisés par les badges Scalar.
- Chaque endpoint a un `OpenApi.Summary`. L'id de ressource va dans l'URL (`params`), jamais dans le body.
- **Middleware par endpoint** (`.middleware(Auth | AdminAuth | OptionalAuth)` sur l'endpoint). Un `.middleware()` sur le groupe ne s'applique qu'aux endpoints ajoutés **avant** lui.
- `error: [...]` liste les erreurs renvoyées par le use case. Les erreurs des middlewares (`UnauthorizedError`, `ForbiddenError` d'`AdminAuth`) sont déclarées par le middleware et ajoutées automatiquement : ne pas les répéter. Une erreur non déclarée = erreur de compilation dans `handleAll`.
- Le groupe est ajouté à la racine dans `_shared/http/api.ts` (`.add(AuthApi).add(UsersApi).add(BusinessesApi)`).

### HTTP : handlers (`<module>.handlers.ts`)

Branchent le contrat sur les use cases et **ne contiennent aucune logique métier** :

```ts
const toGetBusinessDto = (business: Business) => new GetBusinessDto(business);

export const BusinessesHandlersLive = HttpApiBuilder.group(Api, "businesses", (handlers) =>
  Effect.gen(function* () {
    const ports = yield* Effect.context<BusinessRepository>(); // capturés UNE fois
    const run = Effect.provideContext(ports);

    return handlers.handleAll({
      findAll: Effect.fn("businesses.findAll")(function* () {
        const businesses = yield* run(getAllBusinesses());
        return businesses.map(toGetBusinessDto);
      }),
      update: Effect.fn("businesses.update")(function* ({ params: { id }, payload }) {
        return toGetBusinessDto(yield* run(updateBusiness(id, payload)));
      }),
    });
  }),
);
```

- Pourquoi `Effect.context` + `provideContext` : un service réclamé dans un handler devient un besoin **par requête** (`HttpRouter.Request.From<"Requires", R>`), que `Layer.provide` ne satisfait pas. On capture donc les ports à la construction du groupe. Ajouter un port à `Effect.context<A | B>()` est sans risque pour les use cases qui ne s'en servent pas.
- Un handler est une fonction `(request) => Effect` : toujours `Effect.fn("<module>.<endpoint>")`, jamais un `Effect.gen` nu.
- L'acteur vient de `yield* CurrentUser` (ou `MaybeCurrentUser`), fourni par le middleware, puis passé au use case.

### Authentification

- JWT Bearer HS256 (`jose`), access token de 15 min. `POST /auth/register`, `POST /auth/login` et `POST /auth/refresh` renvoient `{ user, token: { accessToken, tokenType, expiresIn } }` et posent le refresh token dans un cookie `slotify_refresh_token` (httpOnly, Secure, SameSite=Strict, `Path=/api/v1/auth`, 30 jours ; `refresh-token.cookie.ts`).
- Le groupe `auth` ne contient que register, login, refresh et logout. Le compte (`PATCH /users/me/email`, `PUT /users/me/password`) et la gestion des admins (`/users/admins`, `AdminAuth`) sont dans `users`, qui passe par `AuthService` (`auth/application/services/auth.service.ts` : `hashPassword`, `verifyPassword`, `resetSessions`) et jamais par les ports d'auth.
- Refresh token : 32 octets aléatoires, seul son SHA-256 est stocké (`refresh_tokens`, port `RefreshTokenRepository`). Chaque `refresh` le révoque et en émet un nouveau dans la même famille (rotation) ; réutiliser un token déjà révoqué révoque toute la famille (vol présumé). `POST /auth/logout` révoque la famille et efface le cookie ; `PUT /users/me/password` révoque toutes les sessions de l'utilisateur et en ouvre une nouvelle. Les tokens expirés sont purgés à chaque login.
- Middlewares (`auth/infrastructure/http/authentication.middleware.ts`) :
  - `Auth` : utilisateur connecté, fournit `CurrentUser` (401 sinon).
  - `AdminAuth` : connecté **et** `role === "admin"`, fournit `CurrentUser` (401 / 403). Vérifie le token lui-même : à utiliser seul, pas en plus d'`Auth`.
  - `OptionalAuth` : fournit `MaybeCurrentUser` (`Option<User>`) ; sans token → anonyme, token invalide → 401.
- Les middlewares capturent `UserRepository | TokenService` à la construction et appellent `authenticateToken` (vérifie le JWT puis recharge l'utilisateur).
- Mots de passe : Argon2id via le port `PasswordHasher`. `verify` prend un `Option` de hash et vérifie contre un hash factice si l'utilisateur est inconnu (pas de fuite par timing).
- Un access token reste valide jusqu'à son expiration même après un logout (pas de liste de révocation) : d'où sa durée courte.

### Layers (composition)

```ts
// <module>.layer.ts
export const BusinessesPortsLive = Layer.mergeAll(DrizzleBusinessRepositoryLive);
export const BusinessesLive = BusinessesHandlersLive.pipe(Layer.provide(BusinessesPortsLive));
```

- `<Module>PortsLive` regroupe les adapters du module ; c'est lui qu'un autre module réutilise (`auth.layer.ts` utilise `UsersPortsLive`).
- Un service de module est exporté **avec ses dépendances déjà fournies** dans `<module>.layer.ts` (`UserServiceLive = UserService.layer.pipe(Layer.provide(UsersPortsLive))`), jamais dans la classe du service (elle est dans `application/` et ne doit pas connaître les adapters), fourni là où il est consommé (`BusinessesPortsLive = Layer.mergeAll(..., UserServiceLive)`) et ajouté à l'`Effect.context<...>()` du handler. Toujours réutiliser la **même constante** : Effect mémoïse les layers par référence.
- `auth.layer.ts` exporte `AuthLive` (routes), `AuthMiddlewareLive` (`Auth`, `AdminAuth`, `OptionalAuth`, partagés par tous les modules) et `AuthServiceLive`. Exception à « fourni là où il est consommé » : `AuthServiceLive` dépend de `UsersPortsLive` et sert à `users`, donc `users.layer.ts` ne peut pas importer `auth.layer.ts` (cycle) ; il est fourni dans `app.layer.ts`, à côté d'`AuthMiddlewareLive`.
- `app.layer.ts` : `HttpApiBuilder.layer(Api)` ← `Layer.provide([AuthLive, UsersLive, BusinessesLive])` ← `Layer.provide([AuthMiddlewareLive, AuthServiceLive, layerProblemDetails])`, + `HttpApiScalar` sur `/api/docs`, puis serveur HTTP, `DatabaseLive`, `AppConfig.layer`.
- `A.pipe(Layer.provide(B))` fournit B **à** A. Un `R` non vide dans `AppLayer` = un layer oublié ; le typecheck le signale (dans `main.ts`).

### Documentation (Scalar)

- `/api/docs` (Scalar) et `/api/docs/openapi.json`. Le bloc *Authentication* (section Introduction) présélectionne le schéma `bearer` : le JWT saisi sert à tous les « Test Request ».
- `_shared/http/api.ts` ajoute un badge (`Auth`, `Admin`, `Optional auth`) à chaque route d'après ses middlewares. Un nouveau middleware d'auth doit y être ajouté.

## Ajouter une feature (checklist)

1. **Domain** : `domain/<nom>.entity.ts` (`XId` brandé, `X` en `Schema.Class`, `CreateX = Omit<X, ...>`), `domain/<nom>.errors.ts` (erreurs taguées, `message`, `httpApiStatus`).
2. **Port** : `application/ports/<nom>.repository.ts` (`Context.Service`, clé `"<module>/XRepository"`).
3. **Use cases** : un fichier par action, `Effect.fn`, acteur en paramètre si la règle en dépend.
4. **Test** (`<module>.test.ts`) : adapter en mémoire (`Layer.effect(Port, Effect.sync(() => { const store = new Map(); return Port.of({...}) }))`) et `it.effect` de `@effect/vitest` (voir `auth.test.ts`). Tester les chemins nominaux **et** chaque erreur métier (`Effect.flip` puis `expect(error._tag)`).
5. **Table + adapter** : `infrastructure/database/<nom>.table.ts`, `drizzle-<nom>.repository.ts`, puis `mise run generate --name add_<nom>` et `mise run migrate`. Relire le SQL généré avant de l'appliquer (colonne `NOT NULL` sans défaut sur une table non vide = migration qui échoue).
6. **HTTP** : DTOs (`dtos/requests`, `dtos/responses`), `<module>.api.ts` (Summary, erreurs, middleware), `<module>.handlers.ts` ; ajouter le groupe dans `_shared/http/api.ts`.
7. **Layer** : `<module>.layer.ts`, puis ajout dans `Layer.provide([...])` de `app.layer.ts`.
8. **Vérifier** : `pnpm typecheck && pnpm lint && pnpm format:check && pnpm test`, puis `mise run dev` et rejouer les cas (Scalar ou `curl`) : succès, 400 (validation), 401 (sans token), 403 (pas admin), 404, 409 si applicable.

## À ne pas faire

- Logique métier dans un handler HTTP ou dans un adapter Drizzle.
- Importer Drizzle, `node:*`, `@node-rs/argon2`, `jose`, HTTP ou un DTO depuis `domain/` ou `application/`.
- Lire un champ d'identité (owner, auteur, rôle) dans le corps de la requête ; il vient de `CurrentUser`.
- Redéfinir dans un DTO une validation qui existe dans l'entité.
- Renvoyer une erreur SQL brute au client ; utiliser `Effect.orDie` ou la traduire en erreur du domain.
- Mettre un `.middleware()` de groupe en croyant qu'il protège les endpoints ajoutés après.
- `return Effect.fail(...)` dans un générateur (renvoie l'Effect comme succès) : `return yield* new XError(...)`.
- Modifier une migration déjà appliquée : en générer une nouvelle.
- Créer une `Schema.Class` à partir d'un objet littéral ; utiliser `new Classe({...})`.

## Production

`Dockerfile` à la racine (Node 24, migrations puis démarrage, healthcheck sur `/api/docs`). Avant la mise en prod : passer `includeDetails` à `false` dans `layerProblemDetails` (`app.layer.ts`), protéger ou retirer `/api/docs`, placer l'API derrière un reverse proxy HTTPS (le Bearer circule en clair sans TLS) et définir un `JWT_SECRET` fort et propre à l'environnement.
