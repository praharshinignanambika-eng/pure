import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { ArrowRight, Bell, ChevronRight, Droplets, Search, ShieldCheck, Sparkles, Wrench } from 'lucide-react-native';
import { categories } from '../../../shared/catalog';
import type { Product } from '../../../shared/types';
import { useCart } from '../../services/cart';
import { router } from 'expo-router';
import { ProductImage } from '../../components/ProductImage';
import { useThemeMode, palette } from '../../services/theme';
import { useProducts } from '../../hooks/useProducts';
import { auth, db } from '../../services/firebase';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { collection, onSnapshot, query as firestoreQuery, where } from 'firebase/firestore';

const navy = '#102B46';
const aqua = '#16B8C4';
const muted = '#748494';
const money = (n: number) => `₹${n.toLocaleString('en-IN')}`;

function ProductCard({ product, price, onPress }: { product: Product; price: number; onPress: () => void }) {
  const { dark } = useThemeMode(); const colors = palette(dark);
  return <Pressable onPress={onPress} style={[styles.productCard,{backgroundColor:colors.surface,borderColor:colors.border}]}>
    <View style={styles.productVisual}><ProductImage product={product} style={styles.productImage} resizeMode="cover"/>
      {!!product.badge && <View style={styles.badge}><Text style={styles.badgeText}>{product.badge}</Text></View>}
      <Text style={styles.visualLabel}>PUREFLOW  ·  {product.category.split(' ')[0].toUpperCase()}</Text>
    </View>
    <Text numberOfLines={1} style={[styles.productName,{color:colors.text}]}>{product.name}</Text>
    <View style={styles.ratingRow}><Text style={styles.rating}>★ {product.rating.toFixed(1)}</Text><Text style={styles.stock}> · In stock</Text></View>
    <Text style={[styles.price,{color:colors.navy}]}>{money(price)}</Text>
  </Pressable>;
}

export default function HomeScreen() {
  const { dark } = useThemeMode(); const colors = palette(dark);
  const { products: liveProducts, isDealer } = useProducts();
  const [user,setUser]=useState<User|null>(null); const [unread,setUnread]=useState(0);
  useEffect(()=>auth?onAuthStateChanged(auth,setUser):undefined,[]);
  useEffect(()=>{if(!user||!db)return;return onSnapshot(firestoreQuery(collection(db,'notifications'),where('uid','==',user.uid)),snap=>setUnread(snap.docs.filter(d=>!d.data().read).length));},[user]);
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const { lines } = useCart();
  const visibleProducts = useMemo(() => liveProducts.filter(p => (!activeCategory || p.category === activeCategory) && (!query || `${p.name} ${p.category}`.toLowerCase().includes(query.toLowerCase()))), [query, activeCategory, liveProducts]);
  const featured = useMemo(() => liveProducts.filter(p=>p.badge).slice(0,10),[liveProducts]);
  return <ScrollView style={[styles.page,{backgroundColor:colors.bg}]} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
    <View style={styles.topline}><View><Text style={styles.eyebrow}>PURE WATER. SMARTER LIVING.</Text><Text style={[styles.greeting,{color:colors.muted}]}>Good morning{user?.displayName?`, ${user.displayName.split(' ')[0]}`:''}</Text><Text style={[styles.customer,{color:colors.navy}]}>Welcome home</Text></View><Pressable onPress={()=>router.push('/notifications')} style={[styles.bell,{backgroundColor:colors.surface,borderColor:colors.border}]}><Bell size={19} color={navy}/>{user&&unread>0&&<View style={styles.dot}/>}</Pressable></View>
    <View style={[styles.search,{backgroundColor:colors.surface,borderColor:colors.border}]}><Search size={18} color={muted}/><TextInput value={query} onChangeText={setQuery} placeholder="Find your perfect purifier" placeholderTextColor="#93A1AE" style={[styles.searchInput,{color:colors.text}]}/></View>
    <View style={styles.hero}>
      <View style={styles.heroContent}><View style={styles.heroTag}><Sparkles size={12} color={aqua}/><Text style={styles.heroTagText}>A CLEARER KIND OF CARE</Text></View><Text style={styles.heroTitle}>Every drop,{`\n`}thoughtfully pure.</Text><Text style={styles.heroBody}>Meet a smarter standard for the water you bring home.</Text><Pressable style={styles.heroButton} onPress={() => setActiveCategory('Water Purifiers')}><Text style={styles.heroButtonText}>Explore purifiers</Text><ArrowRight size={15} color={navy}/></Pressable></View>
      <View style={styles.heroOrb}><Droplets color="#B8F0F0" size={68} strokeWidth={1.1}/><View style={styles.orbRing}/></View>
      <View style={styles.heroFoot}><ShieldCheck size={14} color="#B8F0F0"/><Text style={styles.heroFootText}>Designed for everyday confidence</Text></View>
    </View>
    <View style={styles.sectionHead}><View><Text style={[styles.sectionTitle,{color:colors.navy}]}>Shop by category</Text><Text style={[styles.sectionSub,{color:colors.muted}]}>Find the right fit for your home</Text></View><ChevronRight color={muted} size={18}/></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryList}>{categories.map((item, i) => <Pressable key={item} onPress={() => setActiveCategory(activeCategory === item ? null : item)} style={[styles.category,{backgroundColor:activeCategory===item?colors.lightAqua:colors.surface,borderColor:activeCategory===item?colors.aqua:colors.border}]}><View style={[styles.categoryIcon, activeCategory === item && styles.categoryIconSelected]}>{i < 4 ? <Droplets size={18} color={activeCategory === item ? '#fff' : aqua}/> : <Sparkles size={17} color={activeCategory === item ? '#fff' : aqua}/>}</View><Text numberOfLines={2} style={[styles.categoryText,{color:activeCategory===item?colors.navy:colors.muted}]}>{item}</Text></Pressable>)}</ScrollView>
    <View style={styles.sectionHead}><View><Text style={[styles.sectionTitle,{color:colors.navy}]}>{activeCategory || 'Customer favourites'}</Text><Text style={[styles.sectionSub,{color:colors.muted}]}>{activeCategory ? 'Thoughtfully selected for you' : 'Trusted by homes like yours'}</Text></View><Pressable onPress={() => router.push('/(tabs)/two')}><Text style={styles.viewAll}>View all</Text></Pressable></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.productList}>{(query ? visibleProducts.slice(0, 10) : activeCategory ? visibleProducts.slice(0, 8) : featured).map(p => <ProductCard key={p.id} product={p} price={isDealer&&p.dealerPrice?p.dealerPrice:p.price} onPress={() => router.push({pathname:'/product/[id]',params:{id:p.id}})}/>)}</ScrollView>
    {query.length > 0 && <Text style={styles.resultNote}>{visibleProducts.length} products found</Text>}
    <Pressable onPress={()=>router.push('/service-booking')} style={styles.serviceBanner}><View style={styles.serviceIcon}><Wrench color={aqua} size={19}/></View><View style={{flex:1}}><Text style={styles.serviceTitle}>Care that comes to you</Text><Text style={styles.serviceSub}>Book a purifier service in a few easy steps</Text></View><ArrowRight color={navy} size={17}/></Pressable>
    <View style={styles.delivery}><ShieldCheck size={17} color="#20A477"/><Text style={styles.deliveryText}>Free delivery on orders above ₹1,499</Text></View>
    {lines.length > 0 && <View style={styles.toast}><Text style={styles.toastText}>Your bag · {lines.reduce((sum,line)=>sum+line.quantity,0)} items</Text></View>}
  </ScrollView>;
}

const styles = StyleSheet.create({
  page:{flex:1,backgroundColor:'#F7FAFC'},content:{paddingHorizontal:22,paddingTop:18,paddingBottom:30},
  topline:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:20},eyebrow:{fontSize:9,letterSpacing:1.6,fontWeight:'700',color:aqua,marginBottom:7},greeting:{fontSize:15,color:muted},customer:{fontSize:23,fontWeight:'700',color:navy,letterSpacing:-.5,marginTop:1},bell:{width:42,height:42,borderRadius:15,backgroundColor:'#fff',alignItems:'center',justifyContent:'center',borderWidth:1,borderColor:'#EAF0F3'},dot:{position:'absolute',right:11,top:10,width:7,height:7,borderRadius:4,backgroundColor:aqua,borderWidth:1,borderColor:'#fff'},
  search:{height:48,borderRadius:15,backgroundColor:'#fff',borderWidth:1,borderColor:'#E9EFF3',paddingHorizontal:14,flexDirection:'row',alignItems:'center',gap:10,marginBottom:18},searchInput:{flex:1,fontSize:13,color:navy},
  hero:{height:238,backgroundColor:navy,borderRadius:20,overflow:'hidden',padding:19,marginBottom:26},heroContent:{zIndex:1,width:'75%'},heroTag:{alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:5,backgroundColor:'rgba(255,255,255,.10)',borderRadius:20,paddingHorizontal:9,paddingVertical:5},heroTagText:{fontSize:8,color:'#B8F0F0',letterSpacing:1,fontWeight:'700'},heroTitle:{fontSize:25,lineHeight:30,color:'#fff',fontWeight:'700',letterSpacing:-.7,marginTop:14},heroBody:{color:'#B8C8D6',fontSize:11,lineHeight:16,width:205,marginTop:7},heroButton:{height:35,backgroundColor:'#fff',paddingHorizontal:12,borderRadius:10,alignSelf:'flex-start',flexDirection:'row',alignItems:'center',gap:9,marginTop:12},heroButtonText:{color:navy,fontSize:10,fontWeight:'700'},heroOrb:{position:'absolute',right:-21,top:37,width:127,height:127,borderRadius:64,backgroundColor:'#164366',alignItems:'center',justifyContent:'center'},orbRing:{position:'absolute',width:160,height:160,borderWidth:1,borderColor:'rgba(184,240,240,.14)',borderRadius:80},heroFoot:{position:'absolute',bottom:14,left:19,flexDirection:'row',gap:7,alignItems:'center'},heroFootText:{color:'#C7D8E4',fontSize:9},
  sectionHead:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginBottom:13},sectionTitle:{fontSize:17,fontWeight:'700',color:navy,letterSpacing:-.3},sectionSub:{fontSize:10,color:muted,marginTop:3},categoryList:{gap:10,paddingBottom:25},category:{width:84,minHeight:92,alignItems:'center',justifyContent:'center',gap:8,backgroundColor:'#fff',borderRadius:15,borderWidth:1,borderColor:'#EDF1F4',paddingHorizontal:7,paddingVertical:10},categorySelected:{borderColor:aqua,backgroundColor:'#F0FBFB'},categoryIcon:{width:34,height:34,borderRadius:12,backgroundColor:'#E8F8F8',alignItems:'center',justifyContent:'center'},categoryIconSelected:{backgroundColor:aqua},categoryText:{fontSize:9,lineHeight:12,color:'#546777',textAlign:'center',fontWeight:'600'},viewAll:{fontSize:11,color:aqua,fontWeight:'700'},
  productList:{gap:12,paddingBottom:23},productCard:{width:169,backgroundColor:'#fff',padding:9,borderRadius:16,borderWidth:1,borderColor:'#EDF1F4'},productVisual:{height:118,borderRadius:11,backgroundColor:'#EEF8FA',alignItems:'center',justifyContent:'center',overflow:'hidden'},productImage:{width:'100%',height:'100%'},productArt:{width:65,height:65,borderRadius:23,backgroundColor:'#fff',alignItems:'center',justifyContent:'center',transform:[{rotate:'-7deg'}]},visualLabel:{position:'absolute',bottom:9,fontSize:7,letterSpacing:1,color:'#7F9AA7',fontWeight:'700'},badge:{position:'absolute',left:7,top:7,backgroundColor:'#fff',borderRadius:7,paddingHorizontal:7,paddingVertical:4},badgeText:{color:aqua,fontSize:8,fontWeight:'700'},productName:{fontSize:11,color:navy,fontWeight:'700',marginTop:9},ratingRow:{flexDirection:'row',alignItems:'center',marginTop:5},rating:{fontSize:9,color:'#D89439',fontWeight:'700'},stock:{fontSize:9,color:muted},price:{fontSize:14,color:navy,fontWeight:'700',marginTop:6},resultNote:{fontSize:10,color:muted,marginTop:-13,marginBottom:17},
  serviceBanner:{backgroundColor:'#E8F8F8',padding:13,borderRadius:15,flexDirection:'row',alignItems:'center',gap:11,marginTop:1},serviceIcon:{width:38,height:38,borderRadius:13,backgroundColor:'#fff',alignItems:'center',justifyContent:'center'},serviceTitle:{fontSize:11,color:navy,fontWeight:'700'},serviceSub:{fontSize:9,color:muted,marginTop:3},delivery:{height:43,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7},deliveryText:{fontSize:10,color:'#517062'},toast:{position:'absolute',bottom:24,left:22,right:22,backgroundColor:navy,borderRadius:12,padding:13,alignItems:'center'},toastText:{fontSize:11,color:'#fff',fontWeight:'600'}
});




