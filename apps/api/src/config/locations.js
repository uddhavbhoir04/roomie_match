"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CITY_SLUGS = exports.SUPPORTED_LOCATIONS = void 0;
exports.isSupportedLocality = isSupportedLocality;
/**
 * Supported cities and localities (slugs). Validated on every profile write.
 * Adding a city = adding an entry here (no migration needed). Labels are for clients.
 */
exports.SUPPORTED_LOCATIONS = {
    mumbai: {
        label: "Mumbai",
        state: "Maharashtra",
        localities: {
            andheri: "Andheri",
            powai: "Powai",
            bandra: "Bandra",
            thane: "Thane",
            "navi-mumbai": "Navi Mumbai",
            goregaon: "Goregaon",
            malad: "Malad",
            "vile-parle": "Vile Parle",
            santacruz: "Santacruz",
            khar: "Khar",
            juhu: "Juhu",
            ghatkopar: "Ghatkopar",
            chembur: "Chembur",
            kurla: "Kurla",
            bkc: "Bandra Kurla Complex",
            "lower-parel": "Lower Parel",
            worli: "Worli",
            dadar: "Dadar",
            vashi: "Vashi",
            kharghar: "Kharghar",
        },
    },
};
exports.CITY_SLUGS = Object.keys(exports.SUPPORTED_LOCATIONS);
function isSupportedLocality(city, locality) {
    const entry = exports.SUPPORTED_LOCATIONS[city];
    return Boolean(entry && Object.hasOwn(entry.localities, locality));
}
