# Publicación de versiones

La publicación en npm está automatizada con
[Changesets](https://github.com/changesets/changesets) y GitHub Actions.
Nadie publica desde su máquina.

## Flujo normal

1. Trabaja en una rama y abre un PR.
2. Antes de pedir revisión, declara el cambio de versión:

   ```bash
   yarn changeset
   ```

Elige `patch`, `minor` o `major` y escribe el resumen en español (ese texto
acaba tal cual en el `CHANGELOG.md`). Se crea un archivo en `.changeset/`;
commitéalo junto con tu código.

3. Mergea el PR a `main`.
4. El workflow `Release` corre CI y, si hay changesets pendientes, abre o
   actualiza un PR llamado **`chore: version packages`**. Ese PR sube la versión
   en `package.json` y escribe el `CHANGELOG.md`. No lo edites a mano.
5. Cuando quieras liberar, mergea el PR `chore: version packages`. Ese merge
   dispara la publicación: `npm publish` con provenance, tag de git y GitHub
   Release.

Varios PRs mergeados antes del paso 5 se acumulan en el mismo PR de versión y
salen en una sola release.

## Merges sin changeset

Un PR sin archivo en `.changeset/` no publica nada y no abre PR de versión.
Es el caso esperado para docs, tests o cambios de CI.

## Requisitos de configuración

- Secret `NPM_TOKEN`: token de npm con permiso de escritura sobre
  `@insoutt/datafast-react` (granular o _automation_; un token clásico con 2FA
  obligatorio falla con `EOTP`).
- Ajuste del repositorio: _Settings → Actions → General → Allow GitHub Actions
  to create and approve pull requests_ debe estar activado, si no el PR de
  versión no se puede crear.
- Provenance requiere que el repositorio siga siendo público y que el job
  `release` mantenga `id-token: write`; si el repositorio pasa a privado, la
  publicación falla.

## Detalles que sorprenden

- El PR `chore: version packages` lo crea `GITHUB_TOKEN`, y GitHub no dispara
  workflows sobre PRs creados por ese token. Por eso ese PR aparece sin checks:
  la validación real ocurre al mergearlo, porque `Release` ejecuta CI antes de
  publicar.
- `.changeset/config.json` tiene `commit: false`: `yarn changeset` ya no
  commitea solo, lo haces tú.
- `yarn local-release` sigue existiendo como salida de emergencia si Actions
  está caído. Ahora commitea el bump de versión él mismo antes de publicar, y
  publica sin provenance. Si el script falla después de que el commit ya se
  hizo, la versión queda commiteada: recupera con `yarn release`, no
  reintentando `yarn local-release`, que aborta en el `git commit` porque ya
  no hay nada que commitear.
- No mergees otros PRs mientras el merge de `chore: version packages` está
  publicando: si otro merge con changeset se cuela en medio, GitHub puede
  cancelar la ejecución pendiente y saltarse la publicación. Si detectas una
  publicación saltada de esta forma, vuelve a lanzar el workflow `Release` a
  mano desde la pestaña Actions (`workflow_dispatch`).

## Si falla

| Síntoma                                         | Causa                                                                     | Arreglo                                                                                                            |
| ----------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `EOTP` al publicar                              | Token clásico con 2FA                                                     | Genera un token granular y `gh secret set NPM_TOKEN`                                                               |
| `ENEEDAUTH`                                     | Falta `registry-url` o el secret                                          | Revisa `.github/workflows/release.yml`                                                                             |
| No aparece el PR de versión                     | Falta el permiso de crear PRs                                             | Activa el ajuste de Actions descrito arriba                                                                        |
| `check-format` falla tras versionar             | CHANGELOG sin formatear                                                   | `yarn version-packages` ya corre Prettier; ejecútalo de nuevo                                                      |
| publicado en npm pero sin tag ni GitHub Release | El re-run no lo repara: `changeset publish` omite la versión ya publicada | Crear el tag a mano (`git tag vX.Y.Z <sha> -m vX.Y.Z && git push origin vX.Y.Z`) y publicar la Release desde la UI |
