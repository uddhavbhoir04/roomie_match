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
exports.getPreferences = exports.savePreferences = exports.updateMyLifestyle = exports.getMyLifestyle = exports.createOrReplaceLifestyle = void 0;
const api_response_js_1 = require("../../utils/api-response.js");
const lifestyleService = __importStar(require("./lifestyle.service.js"));
const createOrReplaceLifestyle = async (req, res) => {
    const { lifestyle, created } = await lifestyleService.upsertLifestyle(req.auth.userId, req.body);
    (0, api_response_js_1.sendSuccess)(res, {
        status: created ? 201 : 200,
        message: created ? "Lifestyle profile created successfully" : "Lifestyle profile saved successfully",
        data: { lifestyle },
    });
};
exports.createOrReplaceLifestyle = createOrReplaceLifestyle;
const getMyLifestyle = async (req, res) => {
    const lifestyle = await lifestyleService.getLifestyle(req.auth.userId);
    (0, api_response_js_1.sendSuccess)(res, { message: "Lifestyle profile fetched successfully", data: { lifestyle } });
};
exports.getMyLifestyle = getMyLifestyle;
const updateMyLifestyle = async (req, res) => {
    const lifestyle = await lifestyleService.updateLifestyle(req.auth.userId, req.body);
    (0, api_response_js_1.sendSuccess)(res, { message: "Lifestyle profile updated successfully", data: { lifestyle } });
};
exports.updateMyLifestyle = updateMyLifestyle;
const savePreferences = async (req, res) => {
    const preferences = await lifestyleService.savePreferences(req.auth.userId, req.body);
    (0, api_response_js_1.sendSuccess)(res, { message: "Lifestyle preferences saved successfully", data: { preferences } });
};
exports.savePreferences = savePreferences;
const getPreferences = async (req, res) => {
    const preferences = await lifestyleService.getPreferences(req.auth.userId);
    (0, api_response_js_1.sendSuccess)(res, { message: "Lifestyle preferences fetched successfully", data: { preferences } });
};
exports.getPreferences = getPreferences;
