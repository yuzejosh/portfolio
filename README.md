# Portfolio

Next.js, TypeScript and plain CSS. One object (a surface and nine balls) becomes each project.

    npm install
    npm run dev    # http://localhost:3000

- `lib/site.ts`: all copy, links, projects and skills
- `lib/scenes.ts`: how the nine balls are arranged for each project, and what each does when pressed (`bold`)
- `lib/stage.ts`: moves the object between arrangements; `PACE` and `SETTLE` set the speed
- `lib/steps.ts`: turns scrolling into projects; `NOTCH` sets how far to scroll for each one after the first
- `lib/shader.ts`: light and shadow, plus what some scenes add: hollows, a chart line, a tracking box, a safe door
- `components/Index.tsx`: the menu on the left
- `app/globals.css`: type, spacing and page layout
- `public/`: images and the résumé
- `components/figures/`: the working example on each project page. `public/work/` holds its images
