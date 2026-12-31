from PIL import Image, ImageDraw, ImageFilter
import numpy as np
im = np.array(Image.open('ferramentas/logo/originais/logo-original.png').convert('RGBA')).astype(float)
rgb, a0 = im[..., :3], im[..., 3] / 255
B = np.array([34, 124, 200.])
OURO = np.array([190, 146, 97.])
FUNDO = (244, 239, 232)  # off-white da paleta: o panda escuro se destaca sem contorno

# 1) gravata azul -> dourada (só dentro da área da gravata), preservando o antisserrilhado
y0, y1, x0, x1 = 735, 1035, 588, 674
reg = rgb[y0:y1, x0:x1]
d = np.abs(reg - B).sum(-1)
w = np.clip(1 - d / 160, 0, 1)[..., None]          # quanto do pixel é "azul"
rgb[y0:y1, x0:x1] = reg + w * (OURO - B)

# 2) fundo azul -> transparente (desmistura: cor = (P - (1-a)B)/a)
d = np.linalg.norm(rgb - B, axis=-1)
mask_tie = np.zeros(d.shape, bool); mask_tie[y0:y1, x0:x1] = True
alpha = np.clip(d / 70, 0, 1)
alpha[mask_tie] = 1
alpha = alpha * a0
safe = np.maximum(alpha, 1e-3)[..., None]
cor = np.clip((rgb - (1 - alpha[..., None]) * B) / safe, 0, 255)
cor[mask_tie] = rgb[mask_tie]
painel = np.dstack([cor, alpha * 255]).astype(np.uint8)
panda = Image.fromarray(painel, 'RGBA')
bbox = panda.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox()
panda = panda.crop(bbox)
print('panda', bbox, panda.size)

# 3) olhos: dois pontos claros nas manchas (centros medidos: 508,465 e 752,466)
dr = ImageDraw.Draw(panda)
for cx, cy, dx in ((508, 465, 14), (752, 466, -14)):
    x, y = cx + dx - bbox[0], cy - 14 - bbox[1]
    r = 15
    dr.ellipse((x - r, y - r, x + r, y + r), fill=(244, 239, 232, 255))

# 4) medalha: fundo claro + dois anéis dourados
S = 4  # supersample para anéis lisos
N = 1024 * S
med = Image.new('RGBA', (N, N), (0, 0, 0, 0))
m = ImageDraw.Draw(med)
c = N / 2
def anel(r, w):
    m.ellipse((c - r, c - r, c + r, c + r), outline=(190, 146, 97, 255), width=int(w))
m.ellipse((0, 0, N - 1, N - 1), fill=FUNDO + (255,))
anel(N * 0.471, N * 0.0105)
anel(N * 0.447, N * 0.0035)
med = med.resize((1024, 1024), Image.LANCZOS)

# 5) panda centralizado, com a altura que tinha no oval
alvo_h = int(1024 * 0.70)
esc = alvo_h / panda.size[1]
p = panda.resize((int(panda.size[0] * esc), alvo_h), Image.LANCZOS)
x = (1024 - p.size[0]) // 2
y = int(1024 * 0.15)
# recorta o que passar do anel interno (não deve passar)
camada = Image.new('RGBA', (1024, 1024), (0, 0, 0, 0)); camada.paste(p, (x, y), p)
circ = Image.new('L', (1024, 1024), 0); ImageDraw.Draw(circ).ellipse((1024*0.06, 1024*0.06, 1024*0.94, 1024*0.94), fill=255)
camada.putalpha(Image.fromarray(np.minimum(np.array(camada.getchannel('A')), np.array(circ))))
final = Image.alpha_composite(med, camada)
# Matrizes (não vão para as páginas) ficam junto do script; o que o site usa vai para src/.
final.save('ferramentas/logo/logo-1024.png')
final.resize((512, 512), Image.LANCZOS).save('ferramentas/logo/logo.png')
for tam, nome in ((180, 'apple-touch-icon.png'), (64, 'favicon.png'), (128, 'logo-128.png')):
    final.resize((tam, tam), Image.LANCZOS).save(f'src/{nome}')
print('ok', p.size, x, y)

# ícones da aba do navegador (favicon) a partir do mesmo logo
final.resize((32, 32), Image.LANCZOS).save('src/favicon-32.png')
final.save('src/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
print('favicons ok')
