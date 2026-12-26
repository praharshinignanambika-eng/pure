import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { ArrowRight, Droplets, ShieldCheck, Sparkles, Wrench } from 'lucide-react-native';
import { useThemeMode, palette } from '../services/theme';

const slides = [
  { icon: Droplets, eyebrow: 'WATER, REFINED', title: 'A purer start to\nevery day.', body: 'Thoughtful purification designed around the water your home deserves.' },
  { icon: Sparkles, eyebrow: 'SMARTER SHOPPING', title: 'Find your perfect\nfit, simply.', body: 'Explore trusted essentials, compare details and shop with confidence.' },
  { icon: Wrench, eyebrow: 'CARE THAT LASTS', title: 'Reliable help,\nright at home.', body: 'Book professional service and follow every order from one place.' },
];
export default function WelcomeScreen() {
  const {dark}=useThemeMode(); const c=palette(dark);
  const [phase, setPhase] = useState<'splash' | 'intro'>('splash');
  const [step, setStep] = useState(0);
  const fade = useState(() => new Animated.Value(0))[0];
  useEffect(() => {
    Animated.timing(fade, { toValue: 1, duration: 700, useNativeDriver: true }).start();
    const timer = setTimeout(async () => { const done = await AsyncStorage.getItem('pureflow-onboarding-complete'); if (done === 'true') router.replace('/(tabs)'); else setPhase('intro'); }, 1200);
    return () => clearTimeout(timer);
  }, [fade]);
  const complete = async () => { await AsyncStorage.setItem('pureflow-onboarding-complete', 'true'); router.replace('/(tabs)'); };
  const slide = slides[step];
  const Icon = phase === 'splash' ? Droplets : slide.icon;
  return <View style={[s.page,{backgroundColor:dark?c.bg:'#102B46'}]}><Animated.View style={[s.mark, { opacity: fade, transform: [{ scale: fade.interpolate({ inputRange: [0, 1], outputRange: [.88, 1] }) }] }]}><View style={s.logo}><Icon color="#16B8C4" size={34} strokeWidth={1.6}/></View><Text style={s.brand}>PUREFLOW</Text>{phase === 'splash' ? <Text style={s.splashTag}>Pure Water. Smarter Living.</Text> : null}</Animated.View>
    {phase === 'intro' && <View style={[s.intro,{backgroundColor:c.surface}]}><View style={s.kickerRow}><ShieldCheck size={14} color="#16B8C4"/><Text style={[s.kicker,{color:c.aqua}]}>{slide.eyebrow}</Text></View><Text style={[s.title,{color:c.navy}]}>{slide.title}</Text><Text style={[s.body,{color:c.muted}]}>{slide.body}</Text><View style={s.dots}>{slides.map((_, i) => <View key={i} style={[s.dot, i === step && s.dotActive]}/>)}</View><Pressable style={s.button} onPress={() => step < slides.length - 1 ? setStep(step + 1) : complete()}><Text style={s.buttonText}>{step < slides.length - 1 ? 'Continue' : 'Get started'}</Text><ArrowRight size={16} color="#fff"/></Pressable><Pressable style={s.skip} onPress={complete}><Text style={[s.skipText,{color:c.muted}]}>Skip introduction</Text></Pressable></View>}
    {phase === 'splash' && <View style={s.splashBottom}><View style={s.splashLine}/><Text style={s.splashFoot}>PURE WATER · THOUGHTFULLY DELIVERED</Text></View>}
  </View>;
}
const s = StyleSheet.create({ page:{flex:1,backgroundColor:'#102B46',alignItems:'center',justifyContent:'center',padding:28},mark:{alignItems:'center'},logo:{width:76,height:76,borderRadius:26,backgroundColor:'#fff',alignItems:'center',justifyContent:'center',marginBottom:15},brand:{fontSize:24,fontWeight:'800',letterSpacing:3,color:'#fff'},splashTag:{fontSize:12,color:'#BCD1DC',marginTop:8,letterSpacing:.4},intro:{position:'absolute',left:27,right:27,bottom:37,backgroundColor:'#fff',borderRadius:24,padding:23,paddingTop:22},kickerRow:{flexDirection:'row',alignItems:'center',gap:7},kicker:{fontSize:9,letterSpacing:1.3,fontWeight:'800',color:'#16B8C4'},title:{fontSize:29,lineHeight:35,letterSpacing:-.8,fontWeight:'700',color:'#102B46',marginTop:13},body:{fontSize:13,lineHeight:20,color:'#748494',marginTop:10},dots:{flexDirection:'row',gap:6,marginTop:22,marginBottom:18},dot:{width:6,height:6,borderRadius:4,backgroundColor:'#DCE6EA'},dotActive:{width:20,backgroundColor:'#16B8C4'},button:{height:49,borderRadius:13,backgroundColor:'#102B46',flexDirection:'row',alignItems:'center',justifyContent:'center',gap:10},buttonText:{color:'#fff',fontSize:13,fontWeight:'700'},skip:{alignItems:'center',paddingTop:15},skipText:{fontSize:11,color:'#748494'},splashBottom:{position:'absolute',bottom:37,alignItems:'center'},splashLine:{width:42,height:2,backgroundColor:'#16B8C4',borderRadius:2,marginBottom:11},splashFoot:{fontSize:8,letterSpacing:1.5,color:'#A9C2D0',fontWeight:'700'} });
