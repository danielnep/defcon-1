import {defineConfig} from 'vite';
import {fileURLToPath} from 'node:url';
export default defineConfig({build:{lib:{entry:fileURLToPath(new URL('./ship-volume.mjs',import.meta.url)),formats:['es'],fileName:()=> 'ship-volume.mjs'},minify:true,outDir:process.env.SHIP_BUILD_DIR||'/tmp/defcon3d-018-ship',emptyOutDir:true}});
