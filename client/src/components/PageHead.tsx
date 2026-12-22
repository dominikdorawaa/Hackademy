import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { applyPageHead } from '../lib/seo';

export default function PageHead() {
  const { pathname } = useLocation();
  useEffect(() => { applyPageHead(pathname); }, [pathname]);
  return null;
}
