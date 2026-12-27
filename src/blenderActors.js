// Joint traversal is shared with Blender/export.mjs. Ignore sockets, sprites and
// action-only geometry (the stowed fist, twin blade and extending gun mounts).
window.BlenderActors=(()=>{
  function joints(root){
    const result=[];
    root.traverseVisible(node=>{
      if(node.isGroup&&node.children.some(o=>o.isMesh))result.push(node);
    });
    return result
  }
  // Decode only on first use. Data lives in a classic script so file://, the
  // Android WebView and the self-contained HTML need no fetch or external loader.
  function meshes(index,plasma){
    const T=window.THREE,asset=window.characterMeshes[index],runner=index>=12;
    const palette=asset.colors.map(hex=>new T.Color('#'+hex).toArray().map(x=>Math.round(x*65535)));
    const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(asset.data):
      Uint8Array.from(atob(asset.data),c=>c.charCodeAt(0));
    const view=new DataView(bytes.buffer);
    const paint=runner?new T.MeshPhongMaterial({vertexColors:true,shininess:28,specular:0x393939}):
      new T.MeshStandardMaterial({vertexColors:true,metalness:.51,roughness:.32});
    const light=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
    const materials=[paint,light,plasma];
    let off=0;
    const result=asset.parts.map(part=>{
      const n=part.vertices,geo=new T.BufferGeometry();
      const pos=new Float32Array(3*n),normals=new Int8Array(3*n),colors=new Uint16Array(3*n);
      for(let j=0;j<n;j++,off+=10){
        for(let k=0;k<3;k++){
          pos[j*3+k]=view.getInt16(off+2*k,true)/64;
          normals[j*3+k]=view.getInt8(off+6+k);
        }
        colors.set(palette[bytes[off+9]],j*3);
      }
      geo.setAttribute('position',new T.BufferAttribute(pos,3));
      geo.setAttribute('normal',new T.BufferAttribute(normals,3,true));
      geo.setAttribute('color',new T.BufferAttribute(colors,3,true));
      let total=0;
      part.groups.forEach((count,slot)=>{
        if(count)geo.addGroup(total,count,slot);
        total+=count;
      });
      geo.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer,off,total),1));
      off+=total*2;
      const mesh=new T.Mesh(geo,geo.groups.length===1?materials[geo.groups[0].materialIndex]:materials);
      mesh.name=part.name;
      return mesh
    });
    if(off!==bytes.length)throw Error('角色数据长度不符');
    return result
  }
  function attach(actor,index){
    const asset=window.characterMeshes?.[index];
    if(!asset)return false;
    const targets=joints(actor.root);
    const original=targets.map(node=>node.children.filter(o=>o.isMesh));
    // Check the whole mapping before touching any live joint.
    if(targets.length!==asset.parts.length||original.some((parts,j)=>parts.length!==asset.parts[j].count)){
      console.warn('关节已变更，请重新导出角色',index);
      return false
    }
    const plasma=original.flat().find(o=>o.material.name==='plasma')?.material;
    const parts=meshes(index,plasma);
    targets.forEach((node,j)=>{
      node.remove(...original[j]);node.add(parts[j]);
    });
    // The second sword only appears during the finisher and shares the wrist blade.
    if(actor.secondBlade){
      const blade=parts.find(m=>m.name==='腕刃 01');
      if(blade){
        actor.secondBlade.remove(...actor.secondBlade.children.filter(o=>o.isMesh));
        actor.secondBlade.add(blade.clone())
      }
    }
    actor.root.userData.blender=index;
    return true
  }
  function racer(i){
    const index=i+12,root=new THREE.Group(),parts=meshes(index);
    window.characterMeshes[index].parts.forEach(({matrix,parent},j)=>{
      const part=parts[j];
      new THREE.Matrix4().fromArray(matrix).decompose(part.position,part.quaternion,part.scale);
      (parent===-1?root:parts[parent]).add(part);
    });
    return root
  }
  return {joints,attach,racer}
})();
