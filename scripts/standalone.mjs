import { mkdir, readFile, writeFile } from 'node:fs/promises'

// Embed the compiled application and fonts so the Pages build also runs from a file.
let html=await readFile('dist/index.html','utf8')
const script=html.match(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/)
const style=html.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/)
if (!script || !style) throw new Error('Build assets missing')
const js=await readFile('dist/'+script[1].replace(/^\//,''),'utf8')
const css=await readFile('dist/'+style[1].replace(/^\//,''),'utf8')
const fontLicense=await readFile('src/fonts/LICENSE','utf8')
html=html.replace(script[0],()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script>').replace(style[0],()=>'<style>'+css+'</style>')
html=html.replace('</head>',()=>'<!-- Bundled Inter font license\n'+fontLicense.replaceAll('--','—')+'\n-->\n</head>')
await mkdir('docs',{recursive:true})
await writeFile('dist/index.html',html)
await writeFile('docs/index.html',html)
await writeFile('docs/.nojekyll','')
