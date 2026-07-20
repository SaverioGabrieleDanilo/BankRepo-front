export const environment = {
  apiUrl: 'http://localhost:8080/api',
  keycloak: {
    url: 'http://localhost:9090',
    realm: 'gestionale-banca',
    // Client pubblico dedicato alla SPA (Authorization Code + PKCE, nessun secret
    // nel browser). Il vecchio 'banca-client' confidential (grant password/ROPC,
    // AuthController.login) e' stato rimosso lato backend: la migrazione a questo
    // flusso e' completa, non e' piu' attivo in parallelo nulla.
    clientId: 'banca-spa',
  },
};
