import * as T from './vendor/three.js';
// A small z-buffer rasterizer for devices without GPU acceleration.
// Renders the same scene graph, UVs and camera as the WebGL path.
export class StudioRenderer{
 constructor(c){
  this.c=c;this.ctx=c.getContext('2d');this.cpu=true;
  this.ratio=1;this.w=c.width;this.h=c.height;
  this.textures=new WeakMap();this.colors=new WeakMap();
  this.v=new Float32Array(65536*8);
  this.pv=new T.Matrix4();this.mvp=new T.Matrix4();this.norm=new T.Matrix3()
 }
 getPixelRatio(){return this.ratio}
 setPixelRatio(x){this.ratio=x}
 getSize(v){return v.set(this.w,this.h)}
 setSize(w,h){
  this.w=w;this.h=h;
  const x=Math.round(w*this.ratio),y=Math.round(h*this.ratio);
  if(this.frame && this.c.width===x&&this.c.height===y)return;
  this.c.width=x;this.c.height=y;
  this.frame=this.ctx.createImageData(x,y);this.z=new Float32Array(x*y)
 }
 render(scene,camera){
  if(!this.frame)this.setSize(this.w,this.h);
  scene.updateMatrixWorld();camera.updateMatrixWorld();
  this.pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  this.z.fill(99);this.frame.data.fill(0);
  const meshes=[];
  scene.traverseVisible(m=>{if(m.isMesh)meshes.push(m)});
  meshes.sort((a,b)=>a.renderOrder-b.renderOrder||Number(a.material.transparent)-Number(b.material.transparent));
  for(const m of meshes)this.object(m);
  this.ctx.putImageData(this.frame,0,0)
 }
 object(m){
  const mat=m.material,geo=m.geometry,v=this.v,w=this.c.width,h=this.c.height,depth=this.z,buf=this.frame.data;
  const {position,normal,uv}=geo.attributes,pos=position.array,n=normal?.array,indices=geo.index?.array,uvs=uv?.array;
  const a=this.mvp.multiplyMatrices(this.pv,m.matrixWorld).elements,M=this.norm.getNormalMatrix(m.matrixWorld).elements;
  let tex=null,tw=0,th=0;
  if(mat.map){
   const t=mat.map.image;
   if(!this.textures.has(t))this.textures.set(t,t.getContext('2d').getImageData(0,0,t.width,t.height).data);
   tex=this.textures.get(t);tw=t.width;th=t.height
  }
  if(!this.colors.has(mat))this.colors.set(mat,mat.color.clone().convertLinearToSRGB().multiplyScalar(255));
  const {r,g,b}=this.colors.get(mat);
  const lit=!mat.isMeshBasicMaterial&&!tex,gloss=1-(mat.roughness||0);
  for(let i=0,k=0,q=0;i<pos.length;i+=3,k+=8,q+=2){
   const x=pos[i],y=pos[i+1],z=pos[i+2];
   const iw=1/(a[3]*x+a[7]*y+a[11]*z+a[15]);
   v[k]=((a[0]*x+a[4]*y+a[8]*z+a[12])*iw+1)*w*.5-.5;
   v[k+1]=(1-(a[1]*x+a[5]*y+a[9]*z+a[13])*iw)*h*.5-.5;
   v[k+2]=(a[2]*x+a[6]*y+a[10]*z+a[14])*iw;
   if(tex){v[k+3]=uvs[q]*(tw-1);v[k+4]=(1-uvs[q+1])*(th-1);continue}
   if(!lit){v[k+3]=r;v[k+4]=g;v[k+5]=b;continue}
   let nx=n[i]*M[0]+n[i+1]*M[3]+n[i+2]*M[6],ny=n[i]*M[1]+n[i+1]*M[4]+n[i+2]*M[7],nz=n[i]*M[2]+n[i+1]*M[5]+n[i+2]*M[8];
   const l=1/Math.sqrt(nx*nx+ny*ny+nz*nz||1);nx*=l;ny*=l;nz*=l;
   const key=Math.max(0,-nx*.47+ny*.69+nz*.55);
   const light=.60+ny*.16+.43*key;
   const rim=1-Math.min(1,Math.max(0,.15*ny+.99*nz));
   const pink=Math.max(0,nx*.77+ny*.18-nz*.61)*(rim*rim+.28);
   const blue=Math.max(0,-.82*nx+.34*ny-.46*nz)*(rim*rim+.24);
   let h1=Math.max(0,-.296*nx+.443*ny+.846*nz);
   h1*=h1;h1*=h1;h1*=h1;h1*=h1;h1*=h1;
   const spec=h1*(4+74*gloss*gloss);
   v[k+3]=r*(light+.38*pink+.16*blue)+130*pink+35*blue+spec;
   v[k+4]=g*(light-.026+.11*blue)+22*pink+51*blue+spec;
   v[k+5]=b*(light+.07+.17*pink+.25*blue)+79*pink+97*blue+spec+4;
  }
  const count=indices?indices.length:position.count;
  for(let f=0;f<count;f+=3){
   const A=(indices?indices[f]:f)*8,B=(indices?indices[f+1]:f+1)*8,C=(indices?indices[f+2]:f+2)*8;
   const ax=v[A],ay=v[A+1],bx=v[B],by=v[B+1],cx=v[C],cy=v[C+1],dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay;
   const det=dx*ey-dy*ex;
   if(det>=-.000001)continue;
   const left=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),right=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));
   const top=Math.max(0,Math.ceil(Math.min(ay,by,cy))),bottom=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
   if(left>right||top>bottom) continue;
   const du=ey/det,dv=-dy/det,uu=-ex/det,vv=dx/det;
   const z0=v[A+2],z1=v[B+2]-z0,z2=v[C+2]-z0;
   const r0=v[A+3],r1=v[B+3]-r0,r2=v[C+3]-r0,g0=v[A+4],g1=v[B+4]-g0,g2=v[C+4]-g0,b0=v[A+5],b1=v[B+5]-b0,b2=v[C+5]-b0;
   for(let y=top;y<=bottom;y++){
    let u=(left-ax)*du+(y-ay)*uu,t=(left-ax)*dv+(y-ay)*vv;
    for(let x=left,j=y*w+left;x<=right;x++,j++,u+=du,t+=dv){
     if(u<-.000001||t<-.000001||u+t>1.000001)continue;
     const z=z0+u*z1+t*z2;
     if(z>=depth[j])continue;
     const off=j*4;
     let R=r0+u*r1+t*r2,G=g0+u*g1+t*g2,B=b0+u*b1+t*b2;
     if(tex){
      const ti=(((R+.5)|0)+((G+.5)|0)*tw)*4,alpha=tex[ti+3];
      if(!alpha)continue;
      R=tex[ti];G=tex[ti+1];B=tex[ti+2];
      if(alpha<255){
       const dst=buf[off+3]*(1-alpha/255),out=alpha+dst;
       buf[off]=(R*alpha+buf[off]*dst)/out;buf[off+1]=(G*alpha+buf[off+1]*dst)/out;
       buf[off+2]=(B*alpha+buf[off+2]*dst)/out;buf[off+3]=out;continue
      }
     }
     depth[j]=z;buf[off]=R;buf[off+1]=G;buf[off+2]=B;buf[off+3]=255
    }
   }
  }
 }
}
