import {art,ctx,snap} from './draw'
import {UI} from '../src/ui'
import {Session,type Screen} from '../src/session'
import {neutral} from '../src/content'

const g=new Session(),ui=new UI(ctx,art)
g.clock=1.6;g.canFullscreen=true
for(const screen of ['title','chapters','options','brief','pause','play','won','failed','ending','credits'] as Screen[]){
  g.show(screen);g.elapsed=1.45
  ui.draw(g,neutral())
  snap(screen)
}
for(let i=0;i<5;i++){
 g.begin(i);g.elapsed=1.4
 ui.draw(g,neutral());snap('brief-'+i)
 g.show('play')
 ui.draw(g,neutral());snap('stage-'+g.stage.id)
}
