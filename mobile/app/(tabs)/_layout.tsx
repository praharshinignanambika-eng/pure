import { Tabs } from 'expo-router';
import { Home, Search, ShoppingBag, UserRound } from 'lucide-react-native';
import { useThemeMode, palette } from '../../services/theme';
import { useCart } from '../../services/cart';
export default function TabLayout() {
  const { dark } = useThemeMode(); const p = palette(dark);
  const { lines } = useCart(); const count = lines.reduce((sum,line)=>sum+line.quantity,0);
  return <Tabs screenOptions={{ headerShown:false, tabBarActiveTintColor:p.aqua, tabBarInactiveTintColor:p.muted, tabBarStyle:{height:67,paddingTop:8,paddingBottom:8,backgroundColor:p.surface,borderTopColor:p.border}, tabBarLabelStyle:{fontSize:9,fontWeight:'600'} }}>
    <Tabs.Screen name="index" options={{ title:'Home', tabBarIcon:({color,size})=><Home color={color} size={size}/> }}/>
    <Tabs.Screen name="two" options={{ title:'Explore', tabBarIcon:({color,size})=><Search color={color} size={size}/> }}/>
    <Tabs.Screen name="cart" options={{ title:'Bag', tabBarBadge:count?count:undefined, tabBarBadgeStyle:{backgroundColor:p.aqua,color:'#fff',fontSize:8}, tabBarIcon:({color,size})=><ShoppingBag color={color} size={size}/> }}/>
    <Tabs.Screen name="profile" options={{ title:'Profile', tabBarIcon:({color,size})=><UserRound color={color} size={size}/> }}/>
  </Tabs>;
}
