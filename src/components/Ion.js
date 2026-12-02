// Remplace les icônes Ionicons par leurs équivalents Lucide (même usage : <Ionicons name size color />).
// Les logos de marque (WhatsApp) restent en Ionicons : Lucide n'en a pas.
import { Ionicons as Real } from '@expo/vector-icons';
import {
  ArrowLeft, Camera, ChevronDown, ChevronLeft, ChevronRight, ChevronsUpDown, ChevronUp, Circle, CircleCheck, CirclePlus,
  Eye, EyeOff, House, Images, LayoutGrid, MapPin, MessageCircle, MessageCircleMore, Pencil, Phone, Plus, Search, Square, SquareCheck, Check,
} from 'lucide-react-native';

const MAP = {
  add: [Plus, 2.4], 'add-circle-outline': [CirclePlus], 'arrow-back-outline': [ArrowLeft], 'call-outline': [Phone],
  'camera-outline': [Camera], 'chatbubble-outline': [MessageCircle], 'chatbubble-ellipses-outline': [MessageCircleMore],
  checkmark: [Check, 2.4], 'checkmark-circle': [CircleCheck, 2.4], 'ellipse-outline': [Circle], checkbox: [SquareCheck, 2.4], 'square-outline': [Square],
  'chevron-back': [ChevronLeft], 'chevron-forward': [ChevronRight], 'chevron-up': [ChevronUp], 'chevron-down': [ChevronDown],
  'chevron-expand-outline': [ChevronsUpDown], 'create-outline': [Pencil], 'eye-outline': [Eye], 'eye-off-outline': [EyeOff],
  'grid-outline': [LayoutGrid], 'home-outline': [House], 'images-outline': [Images], 'location-outline': [MapPin], 'search-outline': [Search],
};

export function Ionicons({ name, size = 22, color, style }) {
  const m = MAP[name];
  if (!m) return <Real name={name} size={size} color={color} style={style} />;
  const [Comp, sw = 1.9] = m;
  return <Comp size={size * 0.92} color={color} strokeWidth={sw} style={style} />;
}
