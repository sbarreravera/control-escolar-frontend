import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { GuardianRegistrationComponent } from './guardian-registration.component';
import { GuardianRegistrationService } from './guardian-registration.service';
import { GuardianDeviceEnrollmentService } from '../guardian-device-enrollment/guardian-device-enrollment.service';
import { FeedbackService } from '../../core/ui/feedback.service';

describe('Guardian registration visible validation',()=>{
  it('reports mismatched passwords every time and never submits invalid registration',async()=>{
    const notify=vi.fn();
    const register=vi.fn();
    TestBed.configureTestingModule({imports:[GuardianRegistrationComponent],providers:[
      provideRouter([]),
      {provide:GuardianRegistrationService,useValue:{register,listSchools:()=>of([])}},
      {provide:GuardianDeviceEnrollmentService,useValue:{}},
      {provide:FeedbackService,useValue:{notify}}
    ]});
    const fixture=TestBed.createComponent(GuardianRegistrationComponent);
    const component=fixture.componentInstance;
    fixture.detectChanges();
    component.schoolCode.set('TEST');
    component.fullName.set('Tutor de prueba');
    component.email.set('tutor@example.com');
    component.studentEnrollments.set(['MAT-001']);
    component.password.set('Test-password123');
    component.passwordConfirmation.set('Different-password123');
    await component.submit();
    await component.submit();
    expect(notify).toHaveBeenCalledTimes(2);
    expect(notify).toHaveBeenCalledWith('error','Las contraseñas no coinciden.');
    expect(component.errorMessage()).toBe('Las contraseñas no coinciden.');
    expect(register).not.toHaveBeenCalled();
  });
});
