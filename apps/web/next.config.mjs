
const nextConfig = {
    cacheComponents: true,
    partialPrefetching: true,

    turbopack: {
        rules: {
            "*.css": {
                loaders: ["@tailwindcss/turbopack"],
                as: "*.css",
            },
        },
    },

    async redirects() {
        return [
            {
                source: "/get-started",
                destination: "/register",
                permanent: false,
            },
        ];
    },
};

export default nextConfig;
