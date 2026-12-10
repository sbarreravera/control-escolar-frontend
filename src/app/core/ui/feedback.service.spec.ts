import Swal from 'sweetalert2';
import { FeedbackService } from './feedback.service';

describe('FeedbackService',()=>{
  afterEach(()=>vi.restoreAllMocks());

  it('uses a modal with an explicit dismiss action for validation errors',async()=>{
    const fire=vi.spyOn(Swal,'fire').mockResolvedValue({isConfirmed:true,isDenied:false,isDismissed:false});
    const service=new FeedbackService();
    service.notify('error','Las contraseñas no coinciden.');
    await Promise.resolve();
    await Promise.resolve();
    expect(fire).toHaveBeenCalledWith(expect.objectContaining({
      icon:'error',text:'Las contraseñas no coinciden.',confirmButtonText:'Entendido'
    }));
  });

  it('returns false when a destructive operation is cancelled',async()=>{
    const fire=vi.spyOn(Swal,'fire').mockResolvedValue({isConfirmed:false,isDenied:false,isDismissed:true});
    const service=new FeedbackService();
    expect(await service.confirm('Eliminar tutor')).toBe(false);
    expect(fire).toHaveBeenCalledWith(expect.objectContaining({
      icon:'warning',showCancelButton:true,focusCancel:true,text:'Eliminar tutor'
    }));
  });
});
