import { FeedbackService } from '../../core/ui/feedback.service';
import { FeedbackDirective } from '../../core/ui/feedback.directive';
import { ActionIconComponent } from '../../core/ui/action-icon.component';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  DestroyRef,
  computed,
  inject,
  OnInit,
  signal
} from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import {
  ButtonDirective,
  CardBodyComponent,
  CardComponent,
  CardHeaderComponent,
  FormControlDirective,
  FormDirective
} from '@coreui/angular';
import {
  finalize,
  forkJoin,
  Subject,
  debounceTime
} from 'rxjs';
import {
  AuthService
} from '../../core/auth/auth.service';
import {
  Student
} from '../students/student.models';
import {
  StudentService
} from '../students/student.service';
import {
  CreateGuardianRequest,
  CreateStudentGuardianRequest,
  Guardian,
  GuardianDeletionImpact,
  StudentGuardian,
  UpdateGuardianRequest
} from './guardian.models';
import {
  GuardianService
} from './guardian.service';
import {
  GuardianNotificationInvitationComponent
} from './guardian-notification-invitation.component';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { GuardianDirectoryService, GuardianDirectoryRow, GuardianDirectoryQuery } from './guardian-directory.service';
import { AccessMonitorFilterOptions } from '../access-events/access-monitor.models';
import { ExcelExportButtonComponent } from '../directory/excel-export-button.component';
import { downloadDirectory } from '../directory/directory-download';

@Component({
  selector: 'app-guardians',
  templateUrl: './guardians.component.html',
  styleUrl: './guardians.component.scss',
  imports: [FeedbackDirective, ActionIconComponent, 
    ReactiveFormsModule,
    ExcelExportButtonComponent,
    GuardianNotificationInvitationComponent,
    CardComponent,
    CardHeaderComponent,
    CardBodyComponent,
    FormDirective,
    FormControlDirective,
    ButtonDirective
  ]
})
export class GuardiansComponent implements OnInit {
  private readonly feedback=inject(FeedbackService);


  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly guardianService = inject(GuardianService);
  private readonly studentService = inject(StudentService);

  private readonly directoryService = inject(GuardianDirectoryService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly directorySearch = new Subject<void>();
  private directoryRequestId=0;
  readonly directoryRows=signal<GuardianDirectoryRow[]>([]);
  readonly directoryOptions=signal<AccessMonitorFilterOptions>({cycles:[],groups:[]});
  readonly directoryLoading=signal(true);
  readonly directoryError=signal<string | null>(null);
  readonly exporting=signal(false);
  readonly directoryPage=signal(0);
  readonly directorySize=signal(25);
  readonly directoryTotal=signal(0);
  readonly directoryPages=signal(0);
  readonly showGuardianForm=signal(false);
  readonly showManagement=signal(false);
  readonly directoryForm=this.formBuilder.nonNullable.group({
    search:[''],academicCycleId:[0],schoolGroupId:[0],active:['all']
  });
  readonly directoryGroups=signal<AccessMonitorFilterOptions['groups']>([]);
  private appliedDirectoryQuery:GuardianDirectoryQuery|null=null;
  readonly guardians = signal<Guardian[]>([]);
  readonly students = signal<Student[]>([]);
  readonly studentGuardians =
    signal<StudentGuardian[]>([]);

  readonly loading = signal(false);
  readonly loadingRelationships = signal(false);
  readonly submittingGuardian = signal(false);
  readonly editingGuardianId = signal<number | null>(null);
  readonly submittingRelationship = signal(false);
  readonly removingGuardianId =
    signal<number | null>(null);
  readonly checkingDeletionGuardianId =
    signal<number | null>(null);
  readonly deletingGuardianId =
    signal<number | null>(null);

  readonly errorMessage = signal<string | null>(null);
  readonly successMessage =
    signal<string | null>(null);

  readonly schoolName = computed(
    () =>
      this.authService.currentUser()?.schoolName ??
      'Tu escuela'
  );

  readonly canDeleteGuardians = computed(
    () => this.authService.currentUser()?.role === 'ADMIN'
  );

  readonly guardianForm =
    this.formBuilder.nonNullable.group({
      externalReference: [
        '',
        [
          Validators.maxLength(50)
        ]
      ],
      fullName: [
        '',
        [
          Validators.required,
          Validators.maxLength(150)
        ]
      ],
      phone: [
        '',
        [
          Validators.maxLength(30)
        ]
      ],
      email: [
        '',
        [
          Validators.email,
          Validators.maxLength(150)
        ]
      ]
    });

  readonly relationshipForm =
    this.formBuilder.group({
      studentId: [
        null as number | null,
        [
          Validators.required
        ]
      ],
      guardianId: [
        null as number | null,
        [
          Validators.required
        ]
      ],
      relationship: [
        '',
        [
          Validators.maxLength(50)
        ]
      ],
      primaryContact: [
        false
      ],
      receivesNotifications: [
        true
      ]
    });

  ngOnInit(): void {
    this.directorySearch.pipe(debounceTime(350),takeUntilDestroyed(this.destroyRef))
      .subscribe(()=>this.loadDirectory(0));
    const schoolId=this.authService.currentUser()?.schoolId;
    if(schoolId) {
      this.directoryService.filters(schoolId).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next:options=>this.directoryOptions.set(options),
        error:()=>this.directoryError.set('No se pudieron cargar los ciclos y grupos.')
      });
      this.loadDirectory(0);
    } else { this.directoryLoading.set(false); }
  }

  private directoryQuery():GuardianDirectoryQuery|null {
    const schoolId=this.authService.currentUser()?.schoolId;
    if(!schoolId) return null;
    const f=this.directoryForm.getRawValue();
    return {schoolId,search:f.search.trim() || undefined,academicCycleId:f.academicCycleId || undefined,
      schoolGroupId:f.schoolGroupId || undefined,active:f.active==='all'?undefined:f.active==='active'};
  }

  loadDirectory(page=0):void {
    const query=this.directoryQuery();
    if(!query) return;
    const requestId=++this.directoryRequestId;
    this.directoryLoading.set(true); this.directoryError.set(null);
    this.directoryService.page(query,page,this.directorySize()).pipe(takeUntilDestroyed(this.destroyRef),
      finalize(()=>{if(requestId===this.directoryRequestId) this.directoryLoading.set(false);}))
      .subscribe({
        next:result=>{
          if(requestId!==this.directoryRequestId) return;
          if(result.totalPages>0 && page>=result.totalPages) { this.loadDirectory(result.totalPages-1); return; }
          this.appliedDirectoryQuery=query;
          this.directoryRows.set(result.content); this.directoryPage.set(result.page);
          this.directoryTotal.set(result.totalElements); this.directoryPages.set(result.totalPages);
        },
        error:()=>{if(requestId===this.directoryRequestId) {
          this.appliedDirectoryQuery=null; this.directoryRows.set([]); this.directoryTotal.set(0); this.directoryPages.set(0);
          this.directoryError.set('No se pudo consultar el directorio de tutores.');
        }}
      });
  }

  onDirectorySearch():void { this.directorySearch.next(); }
  onDirectoryCycle():void {
    this.directoryForm.controls.schoolGroupId.setValue(0);
    this.directoryGroups.set(this.directoryOptions().groups.filter(g=>g.academicCycleId===this.directoryForm.controls.academicCycleId.value));
    this.loadDirectory(0);
  }
  clearDirectory():void {
    this.directoryForm.reset({search:'',academicCycleId:0,schoolGroupId:0,active:'all'});
    this.directoryGroups.set([]); this.loadDirectory(0);
  }
  changeDirectorySize(event:Event):void {
    this.directorySize.set(Number((event.target as HTMLSelectElement).value)); this.loadDirectory(0);
  }
  canExportDirectory():boolean {
    return !this.directoryLoading() && this.appliedDirectoryQuery!==null &&
      JSON.stringify(this.appliedDirectoryQuery)===JSON.stringify(this.directoryQuery());
  }
  exportDirectory():void {
    const query=this.appliedDirectoryQuery;
    if(!query || !this.canExportDirectory() || this.exporting()) return;
    this.exporting.set(true); this.directoryError.set(null);
    this.directoryService.exportExcel(query).pipe(takeUntilDestroyed(this.destroyRef),
      finalize(()=>this.exporting.set(false))).subscribe({
        next:blob=>downloadDirectory(blob,'tutores.xlsx'),
        error:()=>this.directoryError.set('No se pudo exportar. Intenta nuevamente o aplica más filtros.')
      });
  }
  openCreateGuardian():void {
    this.resetGuardianForm(); this.showGuardianForm.set(true);
    this.errorMessage.set(null); this.successMessage.set(null);
  }

  toggleManagement(): void {
    this.showManagement.update(value=>!value);
    if(this.showManagement()) this.loadData();
  }

  loadData(): void {
    const schoolId =
      this.authService.currentUser()?.schoolId;

    if (schoolId === null || schoolId === undefined) {
      this.loading.set(false);
      this.errorMessage.set(
        'Tu usuario no tiene una escuela asignada.'
      );
      return;
    }

    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      guardians:
        this.guardianService.findAllBySchool(
          schoolId
        ),
      students:
        this.studentService.findAllBySchool(
          schoolId
        )
    })
      .pipe(
        finalize(() => this.loading.set(false))
      )
      .subscribe({
        next: result => {
          this.guardians.set(result.guardians);
          this.students.set(result.students);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.resolveErrorMessage(error)
          );
        }
      });
  }

  createGuardian(): void {
    if (this.guardianForm.invalid) {
      this.guardianForm.markAllAsTouched();
      this.feedback.notify('warning','Revisa los campos obligatorios o inválidos antes de guardar.');
      return;
    }

    const schoolId =
      this.authService.currentUser()?.schoolId;

    if (schoolId === null || schoolId === undefined) {
      this.errorMessage.set(
        'Tu usuario no tiene una escuela asignada.'
      );
      return;
    }

    this.submittingGuardian.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const formValue =
      this.guardianForm.getRawValue();

    const editableData: UpdateGuardianRequest = {
      fullName: formValue.fullName.trim(),
      phone:
        this.normalizeOptionalText(
          formValue.phone
        ),
      email:
        this.normalizeOptionalText(
          formValue.email
        )?.toLowerCase() ?? null
    };

    const editingGuardianId =
      this.editingGuardianId();

    const request: CreateGuardianRequest = {
      schoolId,
      externalReference:
        this.normalizeOptionalText(
          formValue.externalReference
        )?.toUpperCase() ?? null,
      ...editableData
    };

    const operation = editingGuardianId === null
      ? this.guardianService.create(request)
      : this.guardianService.update(
          editingGuardianId,
          editableData
        );

    operation
      .pipe(
        finalize(
          () => this.submittingGuardian.set(false)
        )
      )
      .subscribe({
        next: guardian => {
          this.guardians.update(current =>
            editingGuardianId === null
              ? [...current, guardian]
              : current.map(item =>
                  item.id === guardian.id
                    ? guardian
                    : item
                )
          );

          this.resetGuardianForm();
          this.loadDirectory(0);

          this.successMessage.set(
            editingGuardianId === null
              ? `El tutor ${guardian.fullName} fue registrado correctamente.`
              : `Los datos de ${guardian.fullName} fueron actualizados correctamente.`
          );
        },
        error: (error: HttpErrorResponse) => {
          if (
            editingGuardianId === null &&
            error.status === 409
          ) {
            this.errorMessage.set(
              'Ya existe un tutor con esa clave en la escuela.'
            );
            return;
          }

          this.errorMessage.set(
            this.resolveErrorMessage(error)
          );
        }
      });
  }

  startEditing(guardian: Guardian): void {
    this.showGuardianForm.set(true);
    this.editingGuardianId.set(guardian.id);
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.guardianForm.reset({
      externalReference:
        guardian.externalReference ?? '',
      fullName: guardian.fullName,
      phone: guardian.phone ?? '',
      email: guardian.email ?? ''
    });
  }

  cancelEditing(): void {
    this.resetGuardianForm();
  }

  requestGuardianDeletion(guardian: Guardian): void {
    if (
      !this.canDeleteGuardians() ||
      this.checkingDeletionGuardianId() !== null ||
      this.deletingGuardianId() !== null
    ) {
      return;
    }

    this.checkingDeletionGuardianId.set(guardian.id);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.guardianService
      .deletionImpact(guardian.id)
      .pipe(
        finalize(() => this.checkingDeletionGuardianId.set(null))
      )
      .subscribe({
        next: async impact => {
          const confirmed = await this.feedback.confirm(
            this.buildGuardianDeletionConfirmation(impact)
          );

          if (confirmed) {
            this.deleteGuardian(guardian);
          }
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.resolveErrorMessage(error)
          );
        }
      });
  }

  private deleteGuardian(guardian: Guardian): void {
    this.deletingGuardianId.set(guardian.id);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.guardianService
      .delete(guardian.id)
      .pipe(
        finalize(() => this.deletingGuardianId.set(null))
      )
      .subscribe({
        next: () => {
          this.guardians.update(current =>
            current.filter(item => item.id !== guardian.id)
          );
          this.studentGuardians.update(current =>
            current.filter(item => item.guardianId !== guardian.id)
          );

          if (this.editingGuardianId() === guardian.id) {
            this.resetGuardianForm();
          }

          if (
            this.relationshipForm.controls.guardianId.value === guardian.id
          ) {
            this.relationshipForm.controls.guardianId.setValue(null);
          }

          this.loadDirectory(this.directoryPage());
          this.successMessage.set(
            `El tutor ${guardian.fullName} fue eliminado definitivamente.`
          );
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.resolveErrorMessage(error)
          );
        }
      });
  }

  private buildGuardianDeletionConfirmation(
    impact: GuardianDeletionImpact
  ): string {
    if (impact.students.length === 0) {
      const activeDevices = impact.activeNotificationDeviceCount > 0
        ? ` Tiene ${impact.activeNotificationDeviceCount} dispositivo(s) con notificaciones activas, que también serán eliminados.`
        : '';

      return `¿Eliminar definitivamente a ${impact.guardianName}?${activeDevices}\n\nTambién se eliminarán su acceso al portal, sesiones, invitaciones y datos de notificaciones asociados. Esta acción no se puede deshacer.`;
    }

    const studentLines = impact.students
      .map(student =>
        `• ${student.studentName} — matrícula ${student.enrollmentNumber}`
      )
      .join('\n');

    const deviceLine = impact.activeNotificationDeviceCount > 0
      ? `\n- ${impact.activeNotificationDeviceCount} dispositivo(s) con notificaciones activas.`
      : '';

    const historyCount =
      impact.notificationLogCount + impact.communicationRecipientCount;
    const historyLine = historyCount > 0
      ? '\n- Su historial de entrega/recepción de notificaciones y avisos asociado.'
      : '';

    return `ATENCIÓN: ${impact.guardianName} está asignado a:\n${studentLines}\n\nAl eliminar este tutor se eliminarán:\n- Todas estas asignaciones alumno-tutor.\n- Su cuenta de acceso al portal, sesiones e invitaciones.\n- Sus dispositivos y configuración de notificaciones.${deviceLine}${historyLine}\n\nLos alumnos y su historial de entradas/salidas NO se eliminarán.\n\nEsta acción no se puede deshacer. ¿Deseas eliminar al tutor definitivamente?`;
  }

  private resetGuardianForm(): void {
    this.showGuardianForm.set(false);
    this.editingGuardianId.set(null);
    this.guardianForm.reset({
      externalReference: '',
      fullName: '',
      phone: '',
      email: ''
    });
  }

  loadStudentGuardians(): void {
    const studentId =
      this.relationshipForm.controls.studentId.value;

    this.studentGuardians.set([]);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (studentId === null) {
      return;
    }

    this.loadingRelationships.set(true);

    this.guardianService
      .findAllByStudent(studentId)
      .pipe(
        finalize(
          () => this.loadingRelationships.set(false)
        )
      )
      .subscribe({
        next: relationships => {
          this.studentGuardians.set(relationships);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.resolveErrorMessage(error)
          );
        }
      });
  }

  createRelationship(): void {
    if (this.relationshipForm.invalid) {
      this.relationshipForm.markAllAsTouched();
      this.feedback.notify('warning','Revisa los campos obligatorios o inválidos antes de guardar.');
      return;
    }

    const formValue =
      this.relationshipForm.getRawValue();

    if (
      formValue.studentId === null ||
      formValue.guardianId === null
    ) {
      return;
    }

    this.submittingRelationship.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const request: CreateStudentGuardianRequest = {
      studentId: formValue.studentId,
      guardianId: formValue.guardianId,
      relationship:
        this.normalizeOptionalText(
          formValue.relationship ?? ''
        ),
      primaryContact:
        formValue.primaryContact === true,
      receivesNotifications:
        formValue.receivesNotifications === true
    };

    this.guardianService
      .linkToStudent(request)
      .pipe(
        finalize(
          () =>
            this.submittingRelationship.set(false)
        )
      )
      .subscribe({
        next: relationship => {
          this.studentGuardians.update(current => [
            ...current,
            relationship
          ]);

          this.relationshipForm.reset({
            studentId: formValue.studentId,
            guardianId: null,
            relationship: '',
            primaryContact: false,
            receivesNotifications: true
          });

          this.loadDirectory(this.directoryPage());
          this.successMessage.set(
            `${relationship.guardianName} fue vinculado con ${relationship.studentName}.`
          );
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.resolveErrorMessage(error)
          );
        }
      });
  }

  async removeRelationship(
    relationship: StudentGuardian
  ): Promise<void> {
    const confirmed = await this.feedback.confirm(
      `¿Deseas desvincular a ${relationship.guardianName} de ${relationship.studentName}?`
    );

    if (!confirmed) {
      return;
    }

    this.removingGuardianId.set(
      relationship.guardianId
    );
    this.errorMessage.set(null);
    this.successMessage.set(null);

    this.guardianService
      .unlinkFromStudent(
        relationship.studentId,
        relationship.guardianId
      )
      .pipe(
        finalize(
          () => this.removingGuardianId.set(null)
        )
      )
      .subscribe({
        next: () => {
          this.studentGuardians.update(
            current =>
              current.filter(
                item =>
                  item.guardianId !==
                  relationship.guardianId
              )
          );

          this.loadDirectory(this.directoryPage());
          this.successMessage.set(
            'El tutor fue desvinculado correctamente.'
          );
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.resolveErrorMessage(error)
          );
        }
      });
  }

  private normalizeOptionalText(
    value: string
  ): string | null {
    const normalizedValue = value.trim();

    return normalizedValue.length > 0
      ? normalizedValue
      : null;
  }

  private resolveErrorMessage(
    error: HttpErrorResponse
  ): string {
    if (error.status === 409) {
      return 'El tutor ya está vinculado con este alumno.';
    }

    if (error.status === 403) {
      return 'No tienes permiso para administrar estos datos.';
    }

    if (error.status === 404) {
      return 'No se encontró el alumno o tutor solicitado.';
    }

    if (error.status === 0) {
      return 'No fue posible conectarse con el servidor.';
    }

    return 'Ocurrió un error al procesar la solicitud.';
  }
}
