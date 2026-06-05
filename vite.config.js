import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages 서브경로(/dividend-tax-picker/) 배포용 base.
// 로컬 dev에서도 동일 경로지만 vite dev 서버가 자동 처리.
export default defineConfig({
  plugins: [react()],
  base: "/dividend-tax-picker/",
});
