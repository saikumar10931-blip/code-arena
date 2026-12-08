import type {NextConfig} from 'next';
const config: NextConfig = {devIndicators:false,outputFileTracingIncludes:{"/api/platform":["./database/migrations/*.sql"]}};
export default config;

