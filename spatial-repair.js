import * as THREE from 'three';
// Close every visible contour, including openings. Side paint follows the
// original outline UV, so added thickness keeps the source brushwork.
function closeContour(mesh,depth,axis='z'){
 const g=mesh.geometry,p=g.attributes.position,uv=g.attributes.uv,idx=g.index,edges=new Map();
 const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(n=>n.toFixed(5)).join(',');
 for(let i=0;i<(idx?idx.count:p.count);i+=3){const ids=[0,1,2].map(k=>idx?idx.getX(i+k):i+k);for(let k=0;k<3;k++){const a=ids[k],b=ids[(k+1)%3],ka=key(a),kb=key(b),id=ka<kb?ka+'|'+kb:kb+'|'+ka;const e=edges.get(id);if(e)e.count++;else edges.set(id,{a,b,count:1});}}
 const positions=[],coords=[],push=(i,back)=>{const v=new THREE.Vector3().fromBufferAttribute(p,i);if(back)v[axis]-=depth;positions.push(v.x,v.y,v.z);coords.push(uv?uv.getX(i):p.getX(i)/(-p.getZ(i)*1.242640687)+.5,uv?uv.getY(i):p.getY(i)/(-p.getZ(i)*.828427125)+.5);};
 for(const {a,b,count} of edges.values())if(count===1)for(const [i,back] of [[a,0],[b,0],[b,1],[a,0],[b,1],[a,1]])push(i,back);
 if(!positions.length)return;
 const sides=new THREE.BufferGeometry();sides.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));sides.setAttribute('uv',new THREE.Float32BufferAttribute(coords,2));sides.computeVertexNormals();
 const material=new THREE.ShaderMaterial({vertexShader:mesh.material.vertexShader,fragmentShader:mesh.material.fragmentShader,uniforms:{...mesh.material.uniforms,edgeSide:{value:axis==='y'?3:/railing|balustrade/i.test(mesh.name)?2:1}},side:THREE.DoubleSide,transparent:true,depthWrite:false,depthTest:true,toneMapped:false});
 const side=new THREE.Mesh(sides,material);side.name='Painted solid returns';side.renderOrder=mesh.renderOrder+1;mesh.add(side);

}
export function repairSpatialEdges(worlds){
 buildSolidCorridor(worlds[1]);
 buildTerraceBalustrade(worlds[2]);
 for(const world of worlds.slice(0,3)){
  const floors=world.scene.children.filter(o=>/Horizontal stone walkway|Continuous paving beneath|Joined paving along/.test(o.name));
  for(const mesh of floors){
   if(mesh.name==='Joined paving along the walking lane'){
    const end=new THREE.Vector3(world.id===0?8.79:6.9,0,world.id===0?-20.1:-18.2),walk=world.id===0?2.2:1.42,start=new THREE.Vector3(walk*(world.id===0?.55:.13),0,-walk),heading=new THREE.Vector3(world.id===0?walk*.33:3,0,-16).normalize(),d=start.distanceTo(end);
    const curve=new THREE.CubicBezierCurve3(start,start.clone().addScaledVector(heading,d*.28),end.clone().add(new THREE.Vector3(0,0,d*.30)),end),vertices=[],indices=[],width=world.id===0?6.2:6.6;
    for(let i=0;i<=80;i++){const t=i/80,c=curve.getPointAt(t),dir=curve.getTangentAt(t),right=new THREE.Vector3(-dir.z,0,dir.x).normalize().multiplyScalar(width/2);vertices.push(c.x-right.x,-2.015,c.z-right.z,c.x+right.x,-2.015,c.z+right.z);if(i<80){const k=i*2;indices.push(k,k+2,k+1,k+1,k+2,k+3);}}
    mesh.geometry.dispose();mesh.geometry=new THREE.BufferGeometry();mesh.geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));mesh.geometry.setIndex(indices);mesh.geometry.computeVertexNormals();
   }
   const material=world.mat(world.t['present-clean'],world.t['past-clean']);material.uniforms.paving.value=1;
   if(world.eroding?.includes(mesh))material.uniforms.erode.value=1;
   mesh.material.dispose();mesh.material=material;
   const p=mesh.geometry.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,-2.015);p.needsUpdate=true;
   // All paving shares one world-space pattern; no side strips between pieces.
  }
  for(const mesh of world.scene.children){
   if(!mesh.visible||!mesh.isMesh||!mesh.material?.uniforms?.edgeSide)continue;
   if(/Near overhead|Far corridor frames|Distant ewer|Corridor carved railing|Receding carved garden railing/.test(mesh.name)){mesh.material.uniforms.edgeGuard.value=1;mesh.material.uniforms.cutaway.value=/Near overhead|Far corridor frames/.test(mesh.name)?1:/Distant ewer/.test(mesh.name)?3:2;mesh.material.transparent=true;mesh.material.depthWrite=false;}
   if(/gateway|carved.*railing|balustrade|tower, present|overhead beams|corridor frames/i.test(mesh.name)){
    mesh.material.depthTest=true;mesh.material.depthWrite=!mesh.material.transparent;mesh.renderOrder=0;
    closeContour(mesh,/railing|balustrade/i.test(mesh.name)?.24:.48);
   }
  }
 }
}

// Give each physical stone face its own original-painting crop. Ornament belongs
// on the panel front, never stretched over post shafts, cap tops or thin edges.
function stoneFaceUV(geometry,name,w,d){
 const uv=geometry.attributes.uv,n=geometry.attributes.normal,panel=/panel/i.test(name);
 for(let i=0;i<uv.count;i++){
  const u=uv.getX(i),v=uv.getY(i),front=w>d?Math.abs(n.getZ(i))>.5:Math.abs(n.getX(i))>.5;
  if(panel&&front){const x=.281+u*.158,bottom=.257+u*.023,top=.347+u*.021;uv.setXY(i,x,bottom+(top-bottom)*v);}
  else if(/post|column foot/i.test(name)){uv.setXY(i,.302+u*.013,.304+v*.020);}
  else{uv.setXY(i,.302+u*.013,.304+v*.020);}
 }
 uv.needsUpdate=true;return geometry;
}
function buildSolidCorridor(world){
 // The old combined photograph folded several columns into one intersecting
 // sheet. Replace only that structure; keep the painted cloth, lamp and objects.
 for(const object of world.scene.children)if(/Near overhead|Far corridor frames|Corridor carved railing|Stone support beneath|Near blossoms in wind|Near corridor rock/.test(object.name))object.visible=false;
 const start=new THREE.Vector3(.1846,0,-1.42),end=new THREE.Vector3(6.9,0,-18.2),distance=start.distanceTo(end),curve=new THREE.CubicBezierCurve3(start,start.clone().addScaledVector(new THREE.Vector3(3,0,-16).normalize(),distance*.28),end.clone().add(new THREE.Vector3(0,0,distance*.30)),end);
 const wood=world.mat(world.t['corridor-architecture'],world.t['corridor-past-architecture']);wood.uniforms.solidKind.value=1;
 const stone=world.mat(world.t.present,world.t.past);stone.uniforms.solidKind.value=2;stone.uniforms.railUV.value=1;
 const group=new THREE.Group();group.name='Solid painted corridor architecture';world.scene.add(group);
 const box=(name,x,y,z,w,h,d,material,yaw=0)=>{const mesh=new THREE.Mesh(material===stone?stoneFaceUV(new THREE.BoxGeometry(w,h,d),name,w,d):new THREE.BoxGeometry(w,h,d),material);mesh.name=name;mesh.position.set(x,y,z);mesh.rotation.y=yaw;group.add(mesh);return mesh;};
 const stations=[];
 for(let i=0;i<=6;i++){const t=i/6,c=curve.getPointAt(t),dir=curve.getTangentAt(t),right=new THREE.Vector3(-dir.z,0,dir.x).normalize(),yaw=Math.atan2(-dir.x,-dir.z);stations.push({c,right,yaw});
  for(const sign of [-1,1]){const p=c.clone().addScaledVector(right,sign*2.6);box('Timber column',p.x,.57,p.z,.29,5.17,.29,wood,yaw);box('Stone column foot',p.x,-1.88,p.z,.43,.27,.43,stone,yaw);}
  box('Overhead cross beam',c.x,3.10,c.z,5.55,.28,.28,wood,yaw);
  const r=c.clone().addScaledVector(right,-2.78);box('Stone balustrade post',r.x,-1.34,r.z,.24,1.35,.24,stone,yaw);
 }
 for(let i=0;i<stations.length-1;i++){const a=stations[i],b=stations[i+1],mid=a.c.clone().add(b.c).multiplyScalar(.5),dir=b.c.clone().sub(a.c),length=dir.length(),yaw=Math.atan2(-dir.x,-dir.z),right=new THREE.Vector3(-dir.z,0,dir.x).normalize();
  box('Continuous timber roof',mid.x,3.34,mid.z,5.9,.18,Math.max(.1,length-.025),wood,yaw);
  for(const sign of [-1,1]){const p=mid.clone().addScaledVector(right,sign*2.6);box('Longitudinal timber beam',p.x,2.96,p.z,.20,.25,Math.max(.1,length-.025),wood,yaw);}
  const r=mid.clone().addScaledVector(right,-2.78);
  box('Carved stone panel',r.x,-1.37,r.z,.18,.78,Math.max(.2,length-.22),stone,yaw);
  box('Balustrade top rail',r.x,-.87,r.z,.29,.15,length+.13,stone,yaw);
  box('Balustrade grounded sill',r.x,-1.91,r.z,.28,.20,length+.13,stone,yaw);
 }
 const lamp=world.hanging[0];if(lamp){const c=curve.getPointAt(.27);lamp.position.set(c.x,3.12,c.z);}
 const cloth=world.scene.getObjectByName('Wind-stirred ivory curtain');if(cloth){cloth.position.z=-5.5;cloth.material.depthTest=true;cloth.material.depthWrite=false;cloth.material.transparent=true;cloth.material.uniforms.opacity.value=.94;}
 for(const pivot of world.hanging)for(const child of pivot.children)if(child.material){child.material.depthTest=true;child.material.depthWrite=false;}
 box('Curtain suspension rod',4.02,3.07,-14,1.35,.085,.085,wood);
}

function buildTerraceBalustrade(world){
 const original=world.scene.getObjectByName('Carved terrace balustrade');if(original)original.visible=false;
 const floor=world.scene.getObjectByName('Horizontal stone walkway');
 if(floor){const vertices=[-14,-2.015,4,16,-2.015,4,16,-2.015,-18.39,-14,-2.015,-8.24];const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,2,1,0,3,2]);g.computeVertexNormals();floor.geometry.dispose();floor.geometry=g;}
 const material=world.mat(world.t.present,world.t.past);material.uniforms.solidKind.value=2;material.uniforms.railUV.value=1;material.uniforms.erode.value=1;
 const group=new THREE.Group();group.name='Grounded solid terrace balustrade';world.scene.add(group);
 const add=(name,center,w,h,d,yaw=0)=>{const mesh=new THREE.Mesh(stoneFaceUV(new THREE.BoxGeometry(w,h,d),name,w,d),material);mesh.name=name;mesh.position.copy(center);mesh.rotation.y=yaw;mesh.userData.originalTransparent=false;mesh.userData.originalDepthWrite=true;group.add(mesh);world.eroding.push(mesh);return mesh;};
 const a=new THREE.Vector3(-6,0,-10.65),b=new THREE.Vector3(11,0,-16.4),direction=b.clone().sub(a),length=direction.length(),yaw=Math.atan2(-direction.z,direction.x),segments=8;
 for(let i=0;i<=segments;i++){const p=a.clone().lerp(b,i/segments);p.y=-1.29;add('Terrace stone post',p,.28,1.45,.28,yaw);const crown=p.clone();crown.y=-.57;add('Terrace stone post crown',crown,.38,.19,.38,yaw);const foot=p.clone();foot.y=-1.90;add('Terrace stone foot',foot,.37,.23,.37,yaw);}
 for(let i=0;i<segments;i++){const p=a.clone().lerp(b,(i+.5)/segments);p.y=-1.34;add('Terrace carved panel',p,length/segments-.28,.94,.20,yaw);}
 const cap=a.clone().lerp(b,.5);cap.y=-.79;add('Terrace continuous upper cap',cap,length+.28,.16,.31,yaw);
 const sill=a.clone().lerp(b,.5);sill.y=-1.91;add('Terrace continuous ground sill',sill,length+.35,.20,.34,yaw);
 const woman=world.scene.getObjectByName('Woman, only a remembered back');
 if(woman){woman.geometry.computeBoundingBox();woman.position.y=-2.009-woman.geometry.boundingBox.min.y;woman.position.z=-.65;woman.material.uniforms.figureMask.value=1;woman.material.depthTest=true;woman.material.depthWrite=true;woman.renderOrder=30;woman.userData.originalDepthWrite=true;woman.userData.originalTransparent=true;
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1.30,.42),new THREE.ShaderMaterial({uniforms:{memory:world.shared.memory},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float memory;varying vec2 q;void main(){vec2 p=(q-.5)*2.;float a=exp(-dot(p,p)*3.7)*.18*smoothstep(.30,.85,memory);gl_FragColor=vec4(.13,.105,.08,a);}',transparent:true,depthWrite:false,depthTest:true,toneMapped:false}));shadow.name='Soft painted contact shadow';shadow.rotation.x=-Math.PI/2;shadow.position.set(2.65,-2.012,-8.75);shadow.renderOrder=29;world.scene.add(shadow);
 }
}
