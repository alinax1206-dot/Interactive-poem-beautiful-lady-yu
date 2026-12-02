export const RETURN_SECONDS=11.5;
// Both the painted surface and its departing grains use this same release time.
export const PIGMENT_FRONT_GLSL=`
float pigmentHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float pigmentNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pigmentHash(i),pigmentHash(i+vec2(1.,0.)),f.x),mix(pigmentHash(i+vec2(0.,1.)),pigmentHash(i+vec2(1.)),f.x),f.y);}
float pigmentRelease(vec3 p){float across=clamp((10.-p.x)/18.,0.,1.),up=clamp((p.y+2.)/7.,0.,1.);return .8+across*6.6+up*1.25+(pigmentNoise(p.xy*3.1+p.z*.25)-.5)*.55;}
`;
