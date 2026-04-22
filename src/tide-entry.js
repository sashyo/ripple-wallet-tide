/**
 * Tide SDK browser entry point.
 * Bundles @tidecloak/js and exposes IAMService, Models, Tools globally via window.TideSDK.
 */
var tidecloakJS = require("@tidecloak/js");
module.exports = {
  IAMService: tidecloakJS.IAMService,
  Models: tidecloakJS.Models,
  Tools: tidecloakJS.Tools,
  TideCloak: tidecloakJS.TideCloak
};
