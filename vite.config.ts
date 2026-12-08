import { defineConfig } from 'vite'
export default defineConfig({
  base:'./',
  build:{assetsInlineLimit:100000, modulePreload:false},
  server:{allowedHosts:['.preview.chatgpt.site']}
})
