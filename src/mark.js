// Cutouts are transparent, including the fish's eye and gill. The ink follows
// the page in the masthead and the system appearance in standalone SVG files.
const vermilion = '#f33610'
const viewBox = '5 5 116 116'

const crane = `
  <path d="M104 21.5C93 21.2 85 19.4 78 25.7C67 36 51 31.6 37.5 46.5C30 54.8 25.5 54 21 68C20 72 18 78 12.5 82C20 72 17.7 64.8 24.6 55.7C17 61.4 18 71 8 77C16.5 68.3 14 60 24 51.5L17 55.2C21 46 28 40 36 37C25.6 37.7 14 46.7 8.5 58C9 44.3 22 32.5 40 25.8C28 27.1 19.6 33 11.2 43.2C14.1 31.2 30 20.1 46.8 15.4C35 15.8 25.6 21.7 17.4 29.4C26.1 13 48.2 4.3 62.4 8.8C68 10.6 56.1 12.4 53.7 18.8C52 23.1 53.2 27.1 58.2 28.4L55.8 25.1C65 26.1 69.2 28 76.1 21C81 16 84 15.9 88.6 17.4Z"/>
  <path fill="${vermilion}" d="M76 21.1C79.9 12.9 85.3 12.2 89 17.5C84 20.1 83.3 15.6 76 21.1Z"/>`

const fish = `
  <path fill-rule="evenodd" d="M29.8 96.5C49 88.7 58 107 77.2 98.3C97.6 89 107.8 68.5 98 55C92.4 47.2 87.2 41.4 88.2 32C91 41.9 108 38.6 107.2 55.4C107 61.5 103.1 68 102.5 76C106.6 62.9 116.1 57.1 109.2 47C120 54.4 118.9 65.1 111.1 70.8C104 76 104.5 80.5 100.6 89C94.7 102.4 80 116.3 61.4 115.1L71.3 117.6C54 121 36.8 114 28.3 99.5L32 100.9Z
    M40 99.5a2.35 2.35 0 1 1-4.7 0a2.35 2.35 0 1 1 4.7 0
    M46 98.3C53 103.6 49.7 113 41.6 111.2C46.9 109.5 49.1 103.5 46 98.3Z"/>`

// White moon and clouds stay opaque on either background. Only the outer
// silhouettes change from ink to ivory at night.
const sky = `
  <circle class="lunar-disc" cx="62" cy="64" r="25.4" fill="#fff"/>
  <path fill="${vermilion}" d="M36.6 64A25.4 25.4 0 1 1 87.2 67Q72 62 53 70Z"/>
  <circle cx="62" cy="64" r="25.4" stroke="#121314" fill="none" stroke-width="2.15"/>
  <g stroke="#121314" fill="#fff" stroke-linejoin="round" stroke-width="2.05">
    <path d="M96 62.5C82 63.5 81 53 60 63C65 58 60 52 54 54C53 45.6 39.5 46 38.5 54C33 52 29 55 30 59C22 59 23 72 34 67C57 80 67 55 96 62.5Z"/>
    <path d="M31 75C52 80 58 72 69 73C65 78 70 81 74 79C77 87 91 85 91 77C100 77 99 62 88 66.5C81 69 77 62 65 68C45 78 43 72 31 75Z"/>
  </g>
  <path fill="#121314" d="M48 58C46 54 39 61 47 61Q50 61 53 59C51 66 38 65 41 58C43 53 50 54 48 58ZM82 76C78 74 83 70 86 73C89 75 86 77 85 77C87 74 81 73 82 76Z"/>`

// On the full-size seal the cloud ribbons taper to points. The two interiors
// are drawn separately so the ends can be finer than the curls.
const fineSky = `
  <g transform="translate(3.3 3) scale(.095)" fill="#0e0e0e">
    <circle class="lunar-disc" cx="618" cy="642" r="259" fill="#fff"/>
    <path fill="${vermilion}" d="M359 642A259 259 0 1 1 875.8 667C828 680 765 632 703 660Q587 713 432 667Z"/>
    <circle cx="618" cy="642" r="259" fill="none" stroke="#0e0e0e" stroke-width="11"/>
    <path d="M1002 624C906 653 850 566 715 597C671 607 650 620 616 632C653 574 595 539 550 552C535 448 363 457 346 542C310 530 274 554 274 586C208 584 201 688 282 688C324 688 331 661 371 687C462 745 571 715 665 672C745 635 777 617 879 634C937 644 971 637 1002 624Z"/>
    <path fill="#fff" d="M941 632C853 621 816 580 712 609C643 628 609 660 551 660C520 660 511 639 515 626C465 661 385 615 424 565C447 535 506 552 476 583C486 552 421 566 437 601C447 623 487 638 520 610C557 579 590 611 561 624C569 599 517 610 534 637C555 665 634 639 608 587C597 563 555 553 534 578C556 477 340 457 365 565C335 538 270 563 293 599C229 584 221 671 283 674C328 676 323 638 388 682C468 729 574 697 658 660C803 596 820 626 941 632Z"/>
    <path d="M309 637C287 603 351 563 392 647C362 612 320 604 309 637Z"/>
    <path fill="#fff" d="M358 744C440 748 473 776 627 694C792 610 816 686 890 659C973 624 1044 731 957 740C961 763 925 786 905 768C903 871 729 850 746 784C685 812 657 725 706 727C672 720 626 750 571 771C497 804 437 758 358 750Z"/>
    <path d="M275 758C387 698 420 795 625 687C791 600 813 693 888 654C980 607 1063 727 966 747C966 771 938 787 913 780C910 875 738 859 735 795C698 805 658 774 679 735C624 729 596 756 543 760C631 723 678 702 717 730C667 731 697 810 755 771C727 836 920 871 894 754C929 785 963 753 946 733C1028 749 992 622 886 670C825 700 776 615 629 701C438 810 394 722 275 758Z"/>
    <path d="M275 758C406 717 489 818 623 750C487 840 410 717 275 758ZM691 699C746 671 794 706 776 738C766 756 727 752 731 731C771 756 786 685 691 699ZM800 787C764 753 834 728 837 762Q837 774 824 776C840 752 788 754 800 787ZM841 696Q910 744 925 694C950 727 895 759 841 696Z"/>
  </g>`

export const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="currentColor" aria-hidden="true">${crane}${fish}${sky}</svg>`

const standalone = (
  art,
) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="currentColor">
  <style>svg{color:#121314}@media(prefers-color-scheme:dark){svg{color:#fffdf8}}</style>${art}
</svg>`

export const logo = standalone(crane + fish + fineSky)

// A separate drawing for 16–24 px tabs. Keep the split disc legible without the cloud curls.
export const favicon = standalone(`
  <path d="M108 25C92 22 85 24 77 31C65 41 51 29 29 56L10 76L20 56L6 63C12 45 22 36 40 27C27 30 22 33 11 42C22 18 48 4 69 8C55 19 53 31 69 25C78 22 80 12 90 18Z"/>
  <circle class="lunar-disc" cx="61" cy="62" r="19.8" stroke="#141414" stroke-width="5" fill="#fff"/>
  <path fill="${vermilion}" d="M40 64A21 21 0 0 1 82 58Q63 55 40 64Z"/>
  <path fill-rule="evenodd" d="M21 93C49 83 56 107 81 88C103 71 85 53 89 35Q108 42 104 62L112 46C124 68 109 68 104 84C96 108 73 121 49 116Q32 112 21 93ZM42 99a4 4 0 1 1-8 0a4 4 0 1 1 8 0"/>`)
