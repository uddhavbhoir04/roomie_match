"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStats = exports.postAction = exports.getDiscoveryProfile = exports.getDiscovery = void 0;
const api_response_js_1 = require("../../utils/api-response.js");
const discoveryService = __importStar(require("./discovery.service.js"));
const getDiscovery = async (req, res) => {
    const data = await discoveryService.discover(req.auth.userId, req.validatedQuery);
    (0, api_response_js_1.sendSuccess)(res, { message: "Discovery profiles fetched successfully", data });
};
exports.getDiscovery = getDiscovery;
const getDiscoveryProfile = async (req, res) => {
    const data = await discoveryService.viewProfile(req.auth.userId, String(req.params.userId));
    (0, api_response_js_1.sendSuccess)(res, { message: "Profile fetched successfully", data });
};
exports.getDiscoveryProfile = getDiscoveryProfile;
const postAction = async (req, res) => {
    const data = await discoveryService.act(req.auth.userId, req.body);
    const message = data.isMatch ? "It's a match!" : data.action === "LIKE" ? "Profile liked" : "Profile passed";
    (0, api_response_js_1.sendSuccess)(res, { message, data });
};
exports.postAction = postAction;
const getStats = async (req, res) => {
    const data = await discoveryService.stats(req.auth.userId);
    (0, api_response_js_1.sendSuccess)(res, { message: "Discovery stats fetched successfully", data });
};
exports.getStats = getStats;
