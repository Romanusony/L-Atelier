export const shortcuts=[
 ['k','search','Recherche globale'],['n','add','Créer une fiche'],['m','move','Ajuster le stock de la fiche sélectionnée'],
 ['j','purchases','Achats'],['b','trash','Corbeille'],['s','backup','Sauvegarder maintenant'],
 ['g','guide','Démarrer le montage dans la fiche projet'],['ArrowRight','next','Composant suivant sans valider'],['ArrowLeft','previous','Composant précédent']
]
export function shortcut(e,editing=false,dialog=false){
 if(!(e.ctrlKey||e.metaKey)||e.repeat||e.altKey||e.shiftKey||e.isComposing||dialog)return
 const action=shortcuts.find(([k])=>k.toLowerCase()===e.key.toLowerCase())?.[1]
 if(editing&&action!=='search')return
 return action
}
