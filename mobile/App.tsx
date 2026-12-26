import React,{useEffect,useState} from 'react'
import {View,Text,ScrollView,Pressable,TextInput,Linking,StatusBar,Alert,AppState} from 'react-native'
import {Ionicons as Icon} from '@expo/vector-icons'
import {File,Paths} from 'expo-file-system'
import * as N from 'expo-notifications'
import sources from './sources.json'
import guides from './guides.json'
import seed from './seed.json'

const ink='#142b34', teal='#006e61', mint='#aff4cf', gray='#516971'
const tabs=['Today','Jobs','Exams','Settings']
const icons=['sunny','briefcase','library','options'] as const
const feedURL='https://raw.githubusercontent.com/SagarChau750/JobRadar-AI/main/data/jobs.json'
const file=new File(Paths.document,'personal.json')
const initial={name:'',category:'',hour:'20:00',enabled:false,marks:{} as Record<string,boolean>,feed:seed}
function read(){
 try{return file.exists?{...initial,...JSON.parse(file.textSync())}:initial}
 catch{return initial}
}
function date(){return new Date(Date.now()+19800000).toISOString().slice(0,10)}
N.setNotificationHandler({handleNotification:async()=>({shouldShowBanner:true,shouldShowList:true,shouldPlaySound:true,shouldSetBadge:false})})
const box={backgroundColor:'white',padding:18,borderRadius:20,gap:10,marginBottom:12}
const h={fontWeight:'700' as const,fontSize:19,color:ink}
const body={fontSize:15,lineHeight:22,color:gray}
const row={flexDirection:'row' as const,alignItems:'center' as const,gap:10}
function Button({label,on,active=false}:{label:string,on:()=>void,active?:boolean}){
 return <Pressable onPress={on} style={{padding:12,backgroundColor:active?teal:'#e6f4ef',borderRadius:13}}><Text style={{textAlign:'center',fontWeight:'700',color:active?'white':teal}}>{label}</Text></Pressable>
}
export default function App(){
 const [p,set]=useState<typeof initial>(read),[tab,go]=useState(0),[exam,pick]=useState(0),[saved,filter]=useState(false)
 const [day,today]=useState(date),[status,msg]=useState('Checking feed…')
 function update(change:Partial<typeof initial>){set(old=>({...old,...change}))}
 useEffect(()=>{try{file.write(JSON.stringify(p))}catch{Alert.alert('Device storage unavailable')}},[p])
 async function refresh(){
  msg('Checking feed…')
  try{
   const f=await (await fetch(feedURL,{})).json()
   if(!Array.isArray(f.jobs)||!f.jobs.every((j:any)=>typeof j.title==='string'&&Object.hasOwn(sources,j.org)&&/^https:\/\//.test(j.url)))throw Error()
   update({feed:f});msg(f.checked?'Last scan · '+f.checked:'Starter notice · awaiting first scan')
  }catch{msg('Offline or feed unavailable · showing saved data')}
 }
 useEffect(()=>{refresh();const sub=AppState.addEventListener('change',s=>{if(s==='active'){today(date());refresh()}})
 const timer=setInterval(()=>today(date()),60000);return ()=>{sub.remove();clearInterval(timer)}},[])
 async function reminder(){
  try{
   if(p.enabled){await N.cancelAllScheduledNotificationsAsync();update({enabled:false});return}
   if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.hour))return Alert.alert('Enter 24-hour time, e.g. 20:00')
   await N.setNotificationChannelAsync('study',{name:'Daily study',importance:N.AndroidImportance.HIGH})
   if(!(await N.requestPermissionsAsync()).granted)return Alert.alert('Allow notifications in Android settings')
   const [hour,minute]=p.hour.split(':').map(Number)
   await N.cancelAllScheduledNotificationsAsync()
   await N.scheduleNotificationAsync({content:{title:'Your IT study session',body:'Check new notices, then start today’s technical drill.'},trigger:{type:N.SchedulableTriggerInputTypes.DAILY,hour,minute,channelId:'study'}})
   update({enabled:true})
  }catch{Alert.alert('Could not schedule the reminder')}
 }
 const i=new Date(day).getUTCDay()
 const tasks:[string,number][]=[[['Timed IT mock','SQL & indexing','TCP/IP & subnetting','Scheduling & locks','Trees & hashing','OOP & testing','Search & sorting'][i],60],[i%2?'Quant & data interpretation':'Reasoning puzzles',35],['English comprehension',25],['Banking & financial news',15],['Review mistakes',15]]
 const done=tasks.reduce((n,[t,m])=>n+(p.marks[day+t]?m:0),0)
 const [org,title,year,url,analysis,bars,topics]=guides[exam] as [string,string,string,string,string,[string,number][],[string,string][]]
 function check(key:string,label:string){
  return <Pressable key={key} onPress={()=>update({marks:{...p.marks,[key]:!p.marks[key]}})} style={{...row,paddingVertical:6}}>
   <Icon name={p.marks[key]?'checkmark-circle':'ellipse-outline'} size={23} color={teal}/><Text style={{...body,flex:1,color:ink,textDecorationLine:p.marks[key]?'line-through':'none'}}>{label}</Text></Pressable>
 }
 const jobs=p.feed.jobs.filter(j=>!saved||p.marks[j.url])
 return <View style={{flex:1,backgroundColor:'#f2f6f5',paddingTop:(StatusBar.currentHeight||30)+12}}>
 <StatusBar barStyle="dark-content"/>
 <ScrollView key={tab} contentContainerStyle={{paddingHorizontal:18,paddingBottom:32}}>
 <View style={{...row,marginVertical:14}}><Icon name="radio" color={teal} size={26}/><Text style={{...h,flex:1}}>JobRadar <Text style={{color:teal}}>AI</Text></Text><Text style={body}>{day}</Text></View>
 <Text style={{...h,fontSize:29,marginBottom:18}}>{tab===0&&p.name?'Hello, '+p.name:tabs[tab]}</Text>
 {tab===0&&<>
 <View style={{...box,backgroundColor:ink,padding:22}}>
 <Text style={{color:mint,fontWeight:'700'}}>DAILY PLAN   /   2 H 30 MIN</Text>
 <Text style={{...h,color:'white',fontSize:26}}>{done===150?'Session complete':tasks.find(([t])=>!p.marks[day+t])?.[0]}</Text>
 <View style={{height:8,borderRadius:5,backgroundColor:'#38545b'}}><View style={{height:8,width:done/1.5+'%' as any,borderRadius:5,backgroundColor:mint}}/></View>
 <Text style={{color:'white'}}>{done} of 150 minutes completed</Text></View>
 <View style={box}><Text style={h}>Study checklist</Text>{tasks.map(([t,m])=>check(day+t,t+'  ·  '+m+' min'))}</View>
 <Button active label={'Browse IT notices ('+p.feed.jobs.length+')'} on={()=>go(1)}/></>}
 {tab===1&&<>
 <Text style={body}>{status}</Text><View style={{...row,marginVertical:14}}>
 <Button label="All" active={!saved} on={()=>filter(false)}/><Button label="Saved" active={saved} on={()=>filter(true)}/><Button label="Refresh" on={refresh}/></View>
 <Text style={{...body,marginBottom:12}}>Discovery feed includes historical notices. Confirm dates and eligibility in the official advertisement.</Text>
 {!jobs.length&&<Text style={body}>No notices here yet.</Text>}
 {jobs.map(j=><View key={j.url} style={box}><Text style={{color:teal,fontWeight:'700'}}>{j.org}   /   SEEN {j.seen}</Text><Text style={h}>{j.title}</Text><Text style={body}>{j.note}</Text>
 {check(j.url,'Save notice')}{check('applied'+j.url,'Applied')}<Button label="Official source ↗" on={()=>Linking.openURL(j.url)}/></View>)}
 <Text style={h}>Recruitment portals</Text>{Object.entries(sources).map(([k,v])=><Pressable style={{paddingVertical:12}} key={k} onPress={()=>Linking.openURL(v)}><Text style={body}>{k} ↗   ·   {(p.feed.sources as Record<string,string>)[k]||'Unchecked'}</Text></Pressable>)}</>}
 {tab===2&&<>
 <View style={{...row,marginBottom:16,flexWrap:'wrap'}}>{guides.map((g,n)=><Button key={n} label={String(g[0])} active={n===exam} on={()=>pick(n)}/>)}</View>
 <View style={box}><Text style={h}>{title}</Text><Text style={{color:teal}}>{year} · {exam?'Marks by section':'Indicative weights (%)'}</Text>
 {bars.map(([k,v])=><View key={k}><Text style={body}>{k}   ·   {v}</Text><View style={{height:5,borderRadius:5,backgroundColor:teal,width:(100*v/bars[0][1]+'%') as any}}/></View>)}
 <Text style={body}>{analysis}</Text><Button label="Historical notification ↗" on={()=>Linking.openURL(url)}/></View>
 <Text style={h}>Syllabus checklist</Text><Text style={{...body,marginVertical:12}}>Suggested topics for practice. Check the latest notice for changes.</Text>
 {topics.map(([k,v])=><View key={k} style={box}>{check(org+k,k)}<Text style={body}>{v}</Text></View>)}</>}
 {tab===3&&<>
 <View style={box}><Text style={h}>On this phone</Text>
 <TextInput style={body} value={p.name} placeholder="First name" onChangeText={name=>update({name})}/>
 <TextInput style={body} value={p.category} placeholder="Category (optional)" onChangeText={category=>update({category})}/>
 <Text style={body}>For your reference only. Check category certificates and relaxation rules in each notice. Uninstalling clears local progress.</Text></View>
 <View style={box}><Text style={h}>Daily reminder</Text><Text style={body}>24-hour device time · HH:mm</Text>
 <TextInput style={h} editable={!p.enabled} value={p.hour} onChangeText={hour=>update({hour})}/>
 <Button active label={p.enabled?'Turn off reminder':'Enable reminder'} on={reminder}/></View>
 <View style={box}><Text style={h}>Cloud alerts</Text><Text style={body}>Telegram and email run independently through GitHub Actions. Configure delivery privately in your repository.</Text>
 <Button label="Setup guide ↗" on={()=>Linking.openURL('https://github.com/SagarChau750/JobRadar-AI#alerts')}/></View></>}
 </ScrollView>
 <View style={{...row,backgroundColor:'white',paddingTop:12,paddingBottom:32}}>{tabs.map((t,n)=><Pressable key={t} onPress={()=>go(n)} style={{flex:1,alignItems:'center',gap:4}}><Icon name={icons[n]} color={tab===n?teal:gray} size={23}/><Text style={{fontSize:12,color:tab===n?teal:gray,fontWeight:'600'}}>{t}</Text></Pressable>)}</View>
 </View>
}


