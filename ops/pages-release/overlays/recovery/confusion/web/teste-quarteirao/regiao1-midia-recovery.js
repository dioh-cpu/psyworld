import {RECOVERY_POSES} from './regiao1-midia-recovery.generated.js';
const poses = new Set(RECOVERY_POSES || []);
export const recuperacaoLocalAtiva = () => poses.size === 169;
export const poseAusenteEmRecuperacao = (src) => recuperacaoLocalAtiva() && typeof src === 'string' && poses.has(src.replace(/^(?:\.\.\/){3}/,''));
