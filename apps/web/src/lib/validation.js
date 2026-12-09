/** Shared client-side rules that mirror apps/api validators. The API remains the authority. */
/** Indian mobile → "+91XXXXXXXXXX", or null if invalid. Same rule as the backend. */
export function normalizeIndianMobile(input) {
    const digits = input.replace(/[\s\-().]/g, "");
    const match = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(digits);
    return match ? `+91${match[1]}` : null;
}
export const isoToday = () => new Date().toISOString().slice(0, 10);
export const isoInDays = (days) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
export const passwordByteLength = (p) => new TextEncoder().encode(p).length;
/** Heuristic strength meter (UX only — the API enforces the real policy). */
export function passwordStrength(password) {
    if (!password)
        return { score: 0, label: "" };
    let score = 0;
    if (password.length >= 8)
        score++;
    if (password.length >= 12)
        score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password))
        score++;
    if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password))
        score++;
    if (!/\p{L}/u.test(password) || !/\d/.test(password))
        score = Math.min(score, 1);
    const clamped = Math.min(score, 4);
    return { score: clamped, label: ["Too weak", "Weak", "Fair", "Good", "Strong"][clamped] };
}
/** Allows only same-origin relative paths for post-login redirects (prevents open redirects). */
export function safeNextPath(next) {
    if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\"))
        return null;
    if (next.startsWith("/login") || next.startsWith("/register"))
        return null;
    return next;
}
