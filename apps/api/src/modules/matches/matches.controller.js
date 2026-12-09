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
exports.deleteMatch = exports.getMatch = exports.listMatches = void 0;
const api_response_js_1 = require("../../utils/api-response.js");
const matchesService = __importStar(require("./matches.service.js"));
const matchIdOf = (req) => String(req.params.matchId);
const listMatches = async (req, res) => {
    const data = await matchesService.listMatches(req.auth.userId, req.validatedQuery);
    (0, api_response_js_1.sendSuccess)(res, { message: "Matches fetched successfully", data });
};
exports.listMatches = listMatches;
const getMatch = async (req, res) => {
    const data = await matchesService.getMatch(req.auth.userId, matchIdOf(req));
    (0, api_response_js_1.sendSuccess)(res, { message: "Match fetched successfully", data });
};
exports.getMatch = getMatch;
const deleteMatch = async (req, res) => {
    const data = await matchesService.unmatch(req.auth.userId, matchIdOf(req));
    (0, api_response_js_1.sendSuccess)(res, { message: "Unmatched successfully", data });
};
exports.deleteMatch = deleteMatch;
