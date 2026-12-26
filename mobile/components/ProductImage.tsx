import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View, type ImageStyle, type StyleProp } from 'react-native';
import { Image } from 'expo-image';
import type { Product } from '../../shared/types';
import { productImage } from '../constants/product-images';

export function ProductImage({ product, style, resizeMode = 'cover' }: { product: Pick<Product, 'id' | 'category' | 'imageUrl'>; style: StyleProp<ImageStyle>; resizeMode?: "cover" | "contain" | "fill" | "none" | "scale-down" }) {
  const [status, setStatus] = useState<{ uri: string; failed: boolean; loaded: boolean } | null>(null);
  const uri = product.imageUrl && /^https:\/\//i.test(product.imageUrl) ? product.imageUrl : undefined;
  const failed = Boolean(uri && status?.uri === uri && status.failed);
  const loading = Boolean(uri && status?.uri !== uri || uri && status?.uri === uri && !status.loaded && !status.failed);
  const remote = Boolean(uri && !failed);
  const source = remote ? { uri: product.imageUrl } : productImage(product.id, product.category);
  return <View style={[styles.wrap, style]}><Image source={source} style={StyleSheet.absoluteFill} contentFit={resizeMode} cachePolicy="memory-disk" transition={180} onError={() => uri&&setStatus({uri,failed:true,loaded:false})} onLoadEnd={() => uri&&setStatus({uri,failed:false,loaded:true})}/>{remote&&loading&&<ActivityIndicator size="small" color="#16B8C4" style={styles.loading}/>}</View>;
}
const styles=StyleSheet.create({wrap:{overflow:'hidden'},loading:{position:'absolute',right:7,top:7,backgroundColor:'rgba(255,255,255,.84)',borderRadius:20,padding:4}});
