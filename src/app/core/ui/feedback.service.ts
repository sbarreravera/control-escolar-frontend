import { Injectable } from '@angular/core';
import Swal, { SweetAlertIcon, SweetAlertOptions } from 'sweetalert2';

@Injectable({providedIn:'root'})
export class FeedbackService {
  private pending: Promise<unknown> = Promise.resolve();
  private confirming=false;

  notify(icon: SweetAlertIcon, message: string): void {
    const text=message.trim();
    if(!text) return;
    const title=icon==='error'?'No se pudo completar':icon==='warning'?'Revisa la información':icon==='success'?'Operación exitosa':'Información';
    const options: SweetAlertOptions=icon==='success'
      ? {icon,title,text,toast:true,position:'top-end',timer:5000,timerProgressBar:true,showConfirmButton:false,showCloseButton:true}
      : {icon,title,text,confirmButtonText:'Entendido',allowOutsideClick:false};
    this.pending=this.pending.catch(()=>undefined).then(()=>{
      if(options.toast) { void this.open(options).catch(()=>undefined); return; }
      return this.open(options);
    }).catch(()=>undefined);
  }

  async confirm(message:string):Promise<boolean> {
    if(this.confirming) return false;
    this.confirming=true;
    const confirmation=this.pending.catch(()=>undefined).then(()=>this.open({
      icon:'warning',title:'Confirmar acción',text:message,
      showCancelButton:true,confirmButtonText:'Confirmar',cancelButtonText:'Cancelar',
      confirmButtonColor:'#b42318',focusCancel:true,allowOutsideClick:false
    }));
    this.pending=confirmation;
    try { return (await confirmation).isConfirmed; }
    catch { return false; }
    finally { this.confirming=false; }
  }

  private open(options: SweetAlertOptions) {
    // A visible CoreUI modal owns keyboard focus; keep the dialog inside it.
    const target=document.querySelector<HTMLElement>('.modal.show') ?? document.body;
    return Swal.fire({target,heightAuto:false,returnFocus:true,confirmButtonColor:'#5856d6',...options});
  }
}
