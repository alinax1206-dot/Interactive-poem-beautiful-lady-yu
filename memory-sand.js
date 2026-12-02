import {PIGMENT_FRONT_GLSL} from './pigment-front.mjs?v=2.7.0';
import * as THREE from 'three';
// Pigment particles originate on the existing figure and architecture surfaces.
export function createMemorySand(world){
 world.scene.updateMatrixWorld(true);
 const woman=world.scene.getObjectByName('Woman, only a remembered back'),meshes=[];
 world.scene.traverse(o=>{if(o.isMesh&&o.visible&&o.material?.uniforms?.pastPainting&&o!==woman&&!/Sky|walkway|paving|river|water|shadow/i.test(o.name))meshes.push(o);});
 const triangles=mesh=>{const g=mesh.geometry,p=g.attributes.position,uv=g.attributes.uv,idx=g.index,result=[];for(let i=0;i<(idx?idx.count:p.count);i+=3){const ids=[0,1,2].map(k=>idx?idx.getX(i+k):i+k);result.push({v:ids.map(j=>new THREE.Vector3().fromBufferAttribute(p,j).applyMatrix4(mesh.matrixWorld)),uv:ids.map(j=>uv?new THREE.Vector2().fromBufferAttribute(uv,j):new THREE.Vector2())});}return result;};
 const lady=woman?triangles(woman):[],architecture=meshes.flatMap(triangles),positions=[],uvs=[],seeds=[],kinds=[];
 let seed=721;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<6200;i++){const isLady=i<3900&&lady.length,list=isLady?lady:architecture;if(!list.length)continue;const tri=list[Math.floor(random()*list.length)],r=Math.sqrt(random()),t=random(),weights=[1-r,r*(1-t),r*t],pos=new THREE.Vector3(),uv=new THREE.Vector2();for(let j=0;j<3;j++){pos.addScaledVector(tri.v[j],weights[j]);uv.addScaledVector(tri.uv[j],weights[j]);}positions.push(pos.x,pos.y,pos.z);uvs.push(uv.x,uv.y);seeds.push(random());kinds.push(isLady?1:0);}
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('sourceUV',new THREE.Float32BufferAttribute(uvs,2));geometry.setAttribute('seed',new THREE.Float32BufferAttribute(seeds,1));geometry.setAttribute('figure',new THREE.Float32BufferAttribute(kinds,1));
 const uniforms={age:{value:-1},painting:{value:world.t.past},pixelRatio:{value:Math.min(devicePixelRatio||1,2)}};
 const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,depthTest:true,toneMapped:false,vertexShader:`attribute vec2 sourceUV;attribute float seed,figure;uniform float age,pixelRatio;varying vec2 q;varying float alpha,kind;${PIGMENT_FRONT_GLSL}
void main(){float release=pigmentRelease(position)+figure*clamp((position.y+2.)/3.,0.,1.)*3.2+(seed-.5)*.32,t=max(0.,age-release),lift=smoothstep(0.,1.6,t);vec3 p=position;
p.x+=t*t*.035*(.5+seed)+sin(t*1.5+seed*30.)*lift*.11;
p.y+=sin(t*1.1+seed*9.)*lift*.12+t*.055;
p.z-=t*.04+sin(t*1.25+seed*17.)*lift*.09;vec4 view=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*view;gl_PointSize=clamp((1.+seed*.8)*pixelRatio*9./max(3.,-view.z),.7,2.8);q=sourceUV;kind=figure;alpha=smoothstep(0.,.12,t)*(1.-smoothstep(3.,5.8,t))*step(0.,age);}`,fragmentShader:`uniform sampler2D painting;varying vec2 q;varying float alpha,kind;void main(){vec3 pigment=texture2D(painting,q).rgb;float l=dot(pigment,vec3(.2126,.7152,.0722));float warm=smoothstep(.035,.10,pigment.r-pigment.b);float silhouette=max(1.-smoothstep(.07,.16,l),smoothstep(.045,.085,pigment.r-pigment.b));float mask=mix(warm,silhouette,kind);float circle=1.-smoothstep(.18,.5,length(gl_PointCoord-.5));float a=alpha*mask*circle*.62;if(a<.008)discard;gl_FragColor=vec4(mix(pigment,vec3(.83,.68,.43),.18),a);
#include <colorspace_fragment>
}`});
 const points=new THREE.Points(geometry,material);points.name='Remembered pigment carried by wind';points.frustumCulled=false;points.renderOrder=36;world.scene.add(points);
 return {update(age){uniforms.age.value=age;points.visible=age>=0&&age<15;}};
}
