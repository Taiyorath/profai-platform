# EduPlatform Theme & Style Guide

## 🎨 Monochromatic Design System

### Official Color Palette

```css
/* Grayscale/Slate Color Scheme */
--primary-bg:      #0f172a  /* slate-950 - Deep dark background */
--secondary-bg:    #1e293b  /* slate-900 - Section backgrounds */
--tertiary-bg:     #334155  /* slate-700 - Cards and containers */
--hover-bg:        #475569  /* slate-600 - Hover states */

--primary-text:    #f1f5f9  /* slate-50 - Main text */
--secondary-text:  #cbd5e1  /* slate-300 - Supporting text */
--tertiary-text:   #94a3b8  /* slate-400 - Muted text */
--muted-text:      #64748b  /* slate-500 - Disabled/subtle text */

--border-color:    #1e293b  /* slate-800 - Borders */
--border-hover:    #334155  /* slate-700 - Hover borders */

--accent-light:    #e2e8f0  /* slate-100 - CTA buttons */
--accent-dark:     #1e293b  /* slate-900 - Text on accent */
```

## 🔄 Transition Effects

All interactive elements use smooth transitions:

```css
transition: all 0.3s ease;
transition: colors 0.3s ease;
transition: background 0.2s ease;
```

### Hover States
```css
/* Button Hover */
background: #e2e8f0;  /* lighter */
transform: scale(1.05);

/* Card Hover */
background: rgba(30, 41, 59, 0.5);
border-color: #334155;

/* Text Hover */
color: #cbd5e1;  /* lighter text */
```

## 📐 Spacing System

Uses Tailwind's spacing scale (multiples of 4px):

```
p-4   = 16px padding
p-6   = 24px padding
p-8   = 32px padding
gap-8 = 32px gap between elements
```

## 🔤 Typography Hierarchy

### Display Text (Hero)
- `text-5xl sm:text-6xl lg:text-7xl` → 48px - 84px
- `font-bold` 
- Color: `text-slate-50`

### Heading Text (Section titles)
- `text-4xl` → 36px
- `font-bold`
- Color: `text-slate-50`

### Subheading (Section subtitles)
- `text-xl sm:text-2xl` → 20px - 24px
- Color: `text-slate-400`

### Body Text
- `text-base` or `text-lg` → 16px - 18px
- Color: `text-slate-300` or `text-slate-400`

### Small Text (captions, labels)
- `text-sm` → 14px
- Color: `text-slate-400` or `text-slate-500`

## 🎯 Component Styling

### Button Styles

**Primary CTA Button**
```jsx
className="px-8 py-4 bg-slate-100 text-slate-950 font-bold rounded-lg hover:bg-slate-200 transition-all hover:scale-105 text-lg"
```

**Secondary Button**
```jsx
className="px-4 py-2 bg-transparent border border-slate-700 text-slate-400 hover:border-slate-500 hover:text-slate-200 rounded transition-colors"
```

**Back Button**
```jsx
className="px-6 py-2 bg-slate-900 border border-slate-700 text-slate-400 hover:text-slate-200 rounded transition-all"
```

### Card Styles

**Feature Card**
```jsx
className="p-8 rounded-xl border border-slate-800 bg-slate-900/40 hover:bg-slate-900/80 transition-all duration-300 hover:border-slate-700"
```

**Stats Card**
```jsx
className="text-center space-y-2"
// Children: heading (text-4xl font-bold text-slate-100) + subtitle (text-slate-400 text-lg)
```

### Border Styles
- Default: `border border-slate-800`
- Hover: `hover:border-slate-700`
- Subtle: `border-l-2 border-slate-700`
- Accent: `border-l-2 border-slate-400`

## 🌫️ Effects & Overlays

### Gradient Backgrounds
```css
/* Radial gradient glow effect */
background: radial-gradient(circle, rgba(0,240,255,0.05) 0%, rgba(0,0,0,0) 60%);

/* Linear gradient backgrounds */
background: linear-gradient(to-b, rgba(15, 23, 42, 0.5), rgba(15, 23, 42, 1));
```

### Backdrop Effects
```css
backdrop-filter: blur(12px);
background: rgba(15, 23, 42, 0.8);  /* with transparency */
```

### Opacity States
- Hover: `opacity: 0.8` → `opacity: 1`
- Disabled: `opacity: 0.5`
- Muted: `opacity: 0.6`

## ✅ Accessibility

### Color Contrast
- Text on dark: `#f1f5f9` on `#0f172a` ✓ WCAG AAA
- Buttons: `#000000` on `#e2e8f0` ✓ WCAG AAA
- Secondary text: `#94a3b8` on `#0f172a` ✓ WCAG AA

### Focus States
All interactive elements need visible focus:
```css
:focus {
  outline: 2px solid #cbd5e1;
  outline-offset: 2px;
}
```

## 🎬 Animation Principles

### Smooth, Subtle Animations
- All transitions: 0.2s - 0.3s ease
- No jittery or jarring movements
- Hover effects are understated
- Loading animations are smooth

### Timing Examples
```jsx
transition: all 0.3s ease;           /* General */
transition: colors 0.2s ease;        /* Color only */
transition: transform 0.3s ease;     /* Transform only */
hover:scale-105                       /* Subtle scale */
hover:bg-slate-900/80                /* Opacity change */
```

## 📦 Icon Guidelines

Using Lucide React icons:

```jsx
import { ChevronRight, BookOpen, Brain, Zap, Users, Award, ArrowRight } from "lucide-react"

// Usage
<Icon className="w-8 h-8 text-slate-400" />
<Icon className="w-24 h-24 text-slate-500" />
```

### Icon Sizing
- Small: `w-6 h-6` → 24px
- Medium: `w-8 h-8` → 32px
- Large: `w-12 h-12` → 48px
- Extra Large: `w-24 h-24` → 96px

### Icon Colors
- Default: `text-slate-400`
- Muted: `text-slate-500`
- Emphasis: `text-slate-300`
- On accent: `text-slate-950`

## 🔄 Responsive Breakpoints

Tailwind CSS breakpoints used:

```
sm   → 640px   (tablets)
md   → 768px   (small desktops)
lg   → 1024px  (desktops)
xl   → 1280px  (large desktops)
```

### Layout Examples
```jsx
/* Single column → 2 columns at md → 3 columns at lg */
className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"

/* Text sizing */
className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl"

/* Spacing */
className="px-4 sm:px-6 lg:px-8"
```

## 🎨 Design Do's & Don'ts

### ✅ DO:
- Use slate palette only
- Maintain consistent spacing
- Keep transitions smooth
- Ensure high contrast
- Use hover states
- Keep it professional
- Maintain white space
- Use clear hierarchy

### ❌ DON'T:
- Add bright colors
- Use harsh shadows
- Make sudden jumps
- Crowd content
- Use low contrast
- Make it too flashy
- Ignore mobile design
- Break consistent patterns

## 📚 Component Examples

### Feature List Item
```jsx
<div className="flex space-x-4 p-4 rounded-lg hover:bg-slate-800/50 transition-colors">
  <div className="flex-shrink-0 w-1 bg-slate-400 rounded-full" />
  <div>
    <h4 className="font-semibold text-slate-100">{title}</h4>
    <p className="text-sm text-slate-400 mt-1">{description}</p>
  </div>
</div>
```

### Section Header
```jsx
<div className="text-center space-y-4">
  <h3 className="text-4xl font-bold">Section Title</h3>
  <p className="text-slate-400 text-lg">Subtitle or description</p>
</div>
```

### Stats Grid
```jsx
<div className="grid grid-cols-1 md:grid-cols-3 gap-8">
  {stats.map((stat) => (
    <div key={stat.id} className="text-center space-y-2">
      <p className="text-4xl font-bold text-slate-100">{stat.value}</p>
      <p className="text-slate-400">{stat.label}</p>
    </div>
  ))}
</div>
```

---

## 🔗 Quick Reference

**Primary BG Color**: `#0f172a` (slate-950)  
**Primary Text Color**: `#f1f5f9` (slate-50)  
**Button Color**: `#e2e8f0` (slate-100)  
**Border Color**: `#1e293b` (slate-800)  
**Transition Time**: `0.3s ease`  

---

**Last Updated**: April 28, 2026  
**Design Version**: 1.0 - Monochromatic Professional
