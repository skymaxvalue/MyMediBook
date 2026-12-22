// This file can be replaced during build by using the `fileReplacements` array.
// `ng build --prod` replaces `environment.ts` with `environment.prod.ts`.
// The list of file replacements can be found in `angular.json`.

export const environment = {
  production: false,
  OpenIdConnect: {
    Authority: "https://localhost:44367",
    // apiUrl: 'https://skymedibook.runasp.net/api/v1/',
    apiUrl: "https://localhost:44313/api/v1/",
    //Authority: "http://host.docker.internal:9000/",
    //Authority: "http://identityserver",
    localBaseURL: "https://localhost:44313/api/v1/",
    ClientId: "ClassifiedAds.Angular",
  },
  ResourceServer: {
    Endpoint: "https://localhost:44312/api/",
    //Endpoint: "http://host.docker.internal:9002/api/",
    //Endpoint: "http://webapi/api/",
    NotificationEndpoint: "https://localhost:44312/hubs/notification",
    GoogleClientID: "1079667598840-j2p9duji9qkann88e9j55r6dai3mifa8.apps.googleusercontent.com", // gitleaks:allow
  },
  CurrentUrl: "http://localhost:4200/",
};

/*
 * For easier debugging in development mode, you can import the following file
 * to ignore zone related error stack frames such as `zone.run`, `zoneDelegate.invokeTask`.
 *
 * This import should be commented out in production mode because it will have a negative impact
 * on performance if an error is thrown.
 */
// import 'zone.js/plugins/zone-error';  // Included with Angular CLI.
