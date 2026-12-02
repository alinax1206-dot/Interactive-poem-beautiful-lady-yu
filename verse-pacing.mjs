export class VersePacing{
 constructor(seconds=4.5){this.minimum=seconds;this.reset();}
 reset(){this.line='';this.age=0;}
 show(line){if(line!==this.line){this.line=line;this.age=0;}}
 tick(dt){this.age+=Math.max(0,dt);}
 canLeave(next){return !this.line||next===this.line||this.age>=this.minimum;}
}
