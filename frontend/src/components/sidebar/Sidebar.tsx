import type { RefObject } from "react";
import RecommendedBlock from "./RecommendedBlock";
import SearchBlock from "./SearchBlock";
import TagsBlock from "./TagsBlock";
import type { Post } from "../../data/posts";

type SidebarProps = {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
  categories?: string[];
  selectedCategories?: string[];
  onCategoryChange?: (category: string) => void;
  onRandomPost: () => void;
  onShowRecommended: () => void;
  posts: Post[];
  mobileMenuOpen?: boolean;
  onMobileMenuClose?: () => void;
};

import "./Sidebar.css";

function Sidebar({ searchValue, onSearchChange, searchRef, categories = [], selectedCategories = [], onCategoryChange, posts, onRandomPost, onShowRecommended, mobileMenuOpen, onMobileMenuClose }: SidebarProps) {
  return (
    <aside id={mobileMenuOpen === undefined ? undefined : "mobile-sidebar"} className={`sidebar${mobileMenuOpen === undefined ? "" : ` sidebar-mobile-menu${mobileMenuOpen ? " is-open" : ""}`}`} onClick={(event) => {
      if (event.target instanceof Element && event.target.closest(".recommended-list a")) onMobileMenuClose?.();
    }}>
      <SearchBlock searchValue={searchValue} onSearchChange={onSearchChange} searchRef={searchRef} onRandomPost={() => { onRandomPost(); onMobileMenuClose?.(); }} />
      <RecommendedBlock posts={posts} onShowRecommended={() => { onShowRecommended(); onMobileMenuClose?.(); }} />
      {onCategoryChange && <TagsBlock categories={categories} selectedCategories={selectedCategories} onCategoryChange={(category) => { onCategoryChange(category); onMobileMenuClose?.(); }} />}
      {/* <ArchiveBlock /> */}
    </aside>
  );
}

export default Sidebar;
