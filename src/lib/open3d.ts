// 3D를 열지 못했을 때 까닭을 가르고, 까닭과 기기에 맞는 글을 고른다. 화면(Room3D.tsx)과 계산 방법 페이지가 같은 글을 쓴다.

/** webgl: 브라우저가 3D 그림판(WebGL)을 내주지 않는다. broken: 그림판은 있는데 여는 중에 다른 오류가 났다 */
export type Why = 'webgl' | 'broken';
export class NoWebGL extends Error { name = 'NoWebGL'; }
export const whyOf = (e: unknown): Why => (e instanceof NoWebGL ? 'webgl' : 'broken');

/** 3D 그림판을 얻는다. light: 가장자리를 다듬지 않는 가벼운 설정. 받자마자 끊겨 있는 그림판도 못 얻은 것으로 본다. */
export function glOf(canvas: HTMLCanvasElement, light: boolean): WebGL2RenderingContext {
  let why = '';
  const hear = (e: Event) => { why = (e as WebGLContextEvent).statusMessage; };
  canvas.addEventListener('webglcontextcreationerror', hear);
  let gl: WebGL2RenderingContext | null = null;
  try { gl = canvas.getContext('webgl2', { alpha: true, antialias: !light }); } catch (e) { why = String(e); }
  canvas.removeEventListener('webglcontextcreationerror', hear);
  if (!gl) throw new NoWebGL(why || '브라우저가 까닭을 알려 주지 않았어요');
  if (gl.isContextLost()) throw new NoWebGL('받은 그림판이 이미 끊겨 있어요');
  return gl;
}

/** 개발자 도구에 남기는 글 */
export const logOf = (e: unknown, light: boolean) => `[3D] ${whyOf(e) === 'webgl' ? '브라우저가 WebGL을 내주지 않았어요' : 'WebGL은 되는데 다른 오류가 났어요'}. ${light ? '가벼운 설정으로도 안 돼서 안내를 보여 줘요.' : '가벼운 설정으로 한 번 더 해 봐요.'}`;

/** 끊긴 3D를 기다려 보는 시간(ms) */
export const WAIT = 5000;
export const SAY = {
  loading: '방을 세우고 있어요.',
  failed: '3D를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.',
  broken: '3D를 여는 중에 문제가 생겼어요.',
  cut: '3D가 잠깐 끊겼어요. 돌아오면 저절로 다시 그려요.',
  gone: '3D가 끊긴 뒤 돌아오지 않았어요.',
  again: '다시 열기',
  still: '위에서 놓기는 그대로 쓸 수 있어요.',
  sample: '이 방의 모습이 아니라 예시 그림이에요.',
};
/** 3D를 못 쓰는 브라우저에서 해 볼 것. phone: 손가락으로 누르는 기기 */
export const webglText = (phone: boolean) => `이 브라우저에서는 지금 3D를 그리지 못해요. ${phone ? '크롬이나 사파리 같은 다른 브라우저로 열어 보세요.' : '브라우저를 완전히 껐다가 다시 켜 보세요. 그래도 안 되면 브라우저 설정에서 그래픽 가속을 켜 주세요.'}`;
