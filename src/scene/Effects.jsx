import { EffectComposer, Bloom, Vignette, Noise } from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';

// 'high' tier only. Bloom is luminance-thresholded so only the emissive accents
// and dense particle cores glow; everything else stays crisp.
export default function Effects() {
  return (
    <EffectComposer multisampling={4} stencilBuffer={false}>
      <Bloom mipmapBlur intensity={0.7} luminanceThreshold={0.5} luminanceSmoothing={0.35} radius={0.72} />
      <Noise premultiply blendFunction={BlendFunction.SCREEN} opacity={0.35} />
      <Vignette offset={0.28} darkness={0.62} />
    </EffectComposer>
  );
}
