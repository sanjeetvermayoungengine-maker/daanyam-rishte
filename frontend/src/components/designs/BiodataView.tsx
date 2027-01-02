import type { ComponentType } from "react";
import type { TemplateId } from "../../store/bioDataSlice";
import { TemplateViewModern } from "../TemplateView_Modern";
import { TemplateViewPremium } from "../TemplateView_Premium";
import { TemplateViewSplit } from "../TemplateView_Split";
import { TemplateViewTraditional } from "../TemplateView_Traditional";
import { BigPhotoView, BlockPrintView, JaaliView, RegisterView, ToranView, ZariView } from "./OrnamentViews";
import type { BiodataViewProps } from "./viewContent";

export const biodataViews: Record<TemplateId, ComponentType<BiodataViewProps>> = {
  traditional: TemplateViewTraditional,
  modern: TemplateViewModern,
  premium: TemplateViewPremium,
  split: TemplateViewSplit,
  toran: ToranView,
  blockprint: BlockPrintView,
  photo: BigPhotoView,
  register: RegisterView,
  jaali: JaaliView,
  zari: ZariView
};

/** A biodata in the design its family chose. */
export function BiodataView(props: BiodataViewProps) {
  // A link made with a design this page does not know yet still opens.
  const View = biodataViews[props.bioData.template] ?? TemplateViewTraditional;
  return <View {...props} />;
}
