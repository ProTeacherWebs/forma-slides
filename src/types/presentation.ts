export type ModelPreference = "auto" | "gemini" | "groq";

export type SlideLayoutId =
  | "title"
  | "section"
  | "text_media_right"
  | "text_media_left"
  | "two_columns"
  | "three_columns"
  | "big_number"
  | "comparison"
  | "quote"
  | "timeline"
  | "chart_focus"
  | "metrics_and_chart"
  | "freeform";

export type ElementType = "text" | "image" | "chart" | "table" | "diagram" | "shape";

export interface BaseElement {
  id: string;
  type: ElementType;
  x: number; // 0..1280
  y: number; // 0..720
  width: number;
  height: number;
  rotation?: number;
  zIndex: number;
  locked?: boolean;
}

export interface TextElement extends BaseElement {
  type: "text";
  role: "title" | "subtitle" | "body" | "caption" | "stat" | "quote";
  content: string;
  style: {
    fontFamily: string;
    fontSize: number; // px on 1280x720 canvas
    fontWeight: 400 | 500 | 600 | 700;
    fontStyle: "normal" | "italic";
    textDecoration: "none" | "underline";
    color: string;
    textAlign: "left" | "center" | "right";
    lineHeight: number;
    listType?: "none" | "bullet" | "numbered";
  };
}

export interface ChartElement extends BaseElement {
  type: "chart";
  chartKind: "bar" | "line" | "pie" | "donut" | "area";
  title: string;
  categories: string[];
  series: Array<{ name: string; values: number[]; color?: string }>;
  showLegend: boolean;
  showValues: boolean;
}

export interface TableElement extends BaseElement {
  type: "table";
  headers: string[];
  rows: string[][];
  headerBgColor?: string;
  headerTextColor?: string;
}

export interface DiagramElement extends BaseElement {
  type: "diagram";
  variant: "process_steps" | "hierarchy" | "cycle";
  nodes: Array<{ id: string; title: string; subtitle?: string }>;
}

export interface ImageElement extends BaseElement {
  type: "image";
  src: string;
  alt: string;
  objectFit: "cover" | "contain";
  borderRadius?: number;
}

export interface ShapeElement extends BaseElement {
  type: "shape";
  shapeKind: "rect" | "roundRect" | "ellipse" | "line";
  fillColor: string;
  strokeColor?: string;
  strokeWidth?: number;
  opacity?: number;
}

export type SlideElement =
  | TextElement
  | ChartElement
  | TableElement
  | DiagramElement
  | ImageElement
  | ShapeElement;

export interface Slide {
  id: string;
  index: number;
  layoutId: SlideLayoutId;
  backgroundColor?: string;
  notes?: string;
  overflowWarning?: {
    message: string;
    suggestedLayoutId?: SlideLayoutId;
  };
  elements: SlideElement[];
}

export type ThemeDecorativeMotif =
  | "swiss_rules"
  | "studio_frame"
  | "editorial_double_rule"
  | "constructivist_corner"
  | "nordic_band";

export type ThemeCardSurfaceStyle = "flat" | "elevated" | "outlined" | "tinted";
export type ThemeFooterStyle = "editorial_ruled" | "minimal_index" | "mono_stamp" | "hidden";
export type ThemeTableHeaderStyle = "accent" | "subtle" | "underline";

export interface ThemeDefinition {
  id: string;
  name: string;
  description: string;
  isBuiltin: boolean;
  prompt?: string;
  createdAt?: number;
  palette: {
    background: string;
    surface: string;
    textPrimary: string;
    textSecondary: string;
    accent: string;
    accentContrast: string;
    border: string;
    chartColors: string[];
  };
  typography: {
    displayFontVar: string;
    bodyFontVar: string;
    monoFontVar: string;
    displayFontName: string;
    bodyFontName: string;
    titleTransform?: "none" | "uppercase";
    titleScale: number;
    bodyScale?: number;
    titleTracking?: string;
    bodyLineHeight?: number;
    titleWeight?: 600 | 700;
  };
  geometry: {
    cardRadius: number;
    cardBorderWidth: number;
    accentBarPosition: "top" | "left" | "none";
    gridStyle: "clean" | "ruled" | "boxed";
    paddingX?: number;
    titleAlign?: "left" | "center";
    cardSurfaceStyle?: ThemeCardSurfaceStyle;
    decorativeMotif?: ThemeDecorativeMotif;
    footerStyle?: ThemeFooterStyle;
    tableHeaderStyle?: ThemeTableHeaderStyle;
  };
}

export interface Presentation {
  id: string;
  title: string;
  themeId: string;
  slides: Slide[];
  createdAt: number;
  updatedAt: number;
}

export interface ProjectVersion {
  id: string;
  presentationId: string;
  label: string;
  trigger: "auto_ai" | "auto_import" | "manual";
  slidesCount: number;
  themeId: string;
  slidesSnapshot: Slide[];
  createdAt: number;
}

export type ActivityAction =
  | "created"
  | "imported"
  | "ai_edit"
  | "exported_pdf"
  | "exported_pptx"
  | "renamed"
  | "restored_version";

export interface ActivityLogItem {
  id: string;
  presentationId: string;
  presentationTitle: string;
  action: ActivityAction;
  summary: string;
  createdAt: number;
}
