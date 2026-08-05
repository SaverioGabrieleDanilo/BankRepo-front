export const environment = {
  apiUrl: 'http://localhost:8080/api',
  keycloak: {
    url: 'http://localhost:9090',
    realm: 'gestionale-banca',
    // Public client dedicated to the SPA (Authorization Code + PKCE, no secret
    // in the browser). The old confidential 'banca-client' (password/ROPC grant,
    // AuthController.login) has been removed on the backend: the migration to this
    // flow is complete, nothing else runs in parallel anymore.
    clientId: 'banca-spa',
  },
};
