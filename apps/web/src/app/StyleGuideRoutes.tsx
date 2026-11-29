import type { ReactElement } from "react";
import {
  Navigate,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router";
import {
  FIRST_GUIDE_SECTION,
  guideSectionNamed,
  movedGuideSection,
} from "../features/style-guide/guide-sections";
import {
  StyleGuidePage,
  type StyleGuideView,
} from "../features/style-guide/StyleGuidePage";
import {
  STYLE_GUIDE_COMPARE_PARAMETER,
  STYLE_GUIDE_THEME_PARAMETER,
  styleGuideSectionPath,
} from "./paths";

export function styleGuideViewOf(parameters: URLSearchParams): StyleGuideView {
  return {
    themeId: parameters.get(STYLE_GUIDE_THEME_PARAMETER),
    compareThemeId: parameters.get(STYLE_GUIDE_COMPARE_PARAMETER),
  };
}

export function styleGuideSearchOf(view: StyleGuideView): string {
  const parameters = new URLSearchParams();
  if (view.themeId !== null) {
    parameters.set(STYLE_GUIDE_THEME_PARAMETER, view.themeId);
  }
  if (view.compareThemeId !== null) {
    parameters.set(STYLE_GUIDE_COMPARE_PARAMETER, view.compareThemeId);
  }
  const search = parameters.toString();
  return search === "" ? "" : `?${search}`;
}

export function StyleGuideIndexRoute(): ReactElement {
  const [parameters] = useSearchParams();
  return (
    <Navigate
      to={`${styleGuideSectionPath(FIRST_GUIDE_SECTION)}${styleGuideSearchOf(styleGuideViewOf(parameters))}`}
      replace
    />
  );
}

export function StyleGuideSectionRoute(): ReactElement {
  const { section: slug } = useParams();
  const [parameters] = useSearchParams();
  const navigate = useNavigate();
  const section = guideSectionNamed(slug);
  const view = styleGuideViewOf(parameters);
  if (section === null) {
    return (
      <Navigate
        to={`${styleGuideSectionPath(movedGuideSection(slug) ?? FIRST_GUIDE_SECTION)}${styleGuideSearchOf(view)}`}
        replace
      />
    );
  }
  const hrefOf = (target: string, shown: StyleGuideView): string =>
    `${styleGuideSectionPath(target)}${styleGuideSearchOf(shown)}`;
  return (
    <StyleGuidePage
      section={section}
      view={view}
      sectionHref={(target) => hrefOf(target, view)}
      onOpenSection={(target) => {
        void navigate(hrefOf(target, view));
      }}
      onChangeView={(shown) => {
        void navigate(hrefOf(section.slug, shown), { replace: true });
      }}
    />
  );
}
