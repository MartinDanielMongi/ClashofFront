import {defineConfig} from 'vite';

const proxy={'/api':'http://127.0.0.1:3001'};
const local={host:'127.0.0.1',port:5173,strictPort:true,proxy};

export default defineConfig({server:local,preview:{...local}});
