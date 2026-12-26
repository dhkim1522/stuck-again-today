from pathlib import Path
import json
import subprocess

here = Path(__file__).resolve().parent
root = here.parents[3]
binary = next((root / 'node_modules/@esbuild').glob('*/bin/esbuild'))
# Vite 없이 art.tsx의 eager raw SVG glob을 제공한다.
icons = {'../assets/ui-icons/' + p.name: p.read_text()
         for p in (root / 'src/assets/ui-icons').glob('*.svg')}
subprocess.run([binary, 'preview.tsx', '--bundle', '--jsx=automatic', '--minify',
                '--define:import.meta.glob=readIcons',
                '--banner:js=function readIcons(){return ' + json.dumps(icons) + '}',
                '--outfile=preview.js'], cwd=here, check=True)
