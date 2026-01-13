/*global location */
sap.ui.define([
		"zwf1/ues1/controller/BaseController",
		"sap/ui/model/json/JSONModel",
		"sap/ui/model/Filter",
		"sap/ui/model/FilterOperator",
		"zwf1/ues1/model/formatter",
		"zwf1/ues1/controller/SelectSimpleDialog",
		"zwf1/ues1/controller/SelectSimpleODataDialog",
		"zwf1/ues1/controller/SelectTableODataDialog",
		"zwf1/ues1/controller/MessageDialog",
		"sap/ui/core/Fragment",
		"sap/m/MessageBox",
		"zwf1/ues1/model/FormModel",
		"sap/m/Input",
		"sap/m/Button",
		"sap/m/Dialog",
		"sap/m/Label",
		'sap/ui/model/Sorter',
		"zwf1/ues1/controller/EditPolozkyUhradyDialog",
		"zwf1/ues1/controller/EditPolozkyZalohyDialog",
		"zwf1/ues1/controller/CreateSupplierReqDialog"	
	], function (BaseController, JSONModel, Filter, FilterOperator, formatter, SelectSimpleDialog, SelectSimpleODataDialog, SelectTableODataDialog, MessageDialog, Fragment, MessageBox, FormModel, Input, Button, Dialog, Label, Sorter, EditDokladDialog, EditPolozkyZalohyDialog,CreateSupplierReqDialog) {
		"use strict";

		return BaseController.extend("zwf1.ues1.controller.Detail", {

			formatter: formatter,

			/* =========================================================== */
			/* lifecycle methods                                           */
			/* =========================================================== */

			onInit : function () {
				// Model used to manipulate control states. The chosen values make sure,
				// detail page is busy indication immediately so there is no break in
				// between the busy indication for loading the view's meta data
				var oViewModel = new JSONModel({
					busy : false,
					delay : 0,
					persno: null,
					paragraphVisible: false,
					editable: false,
					editVisible: true,
					saveVisible: false,
					buttonStartWFVisible: false,
					buttonEditVisible: false,
					buttonSaveVisible: false,
					buttonApproveVisible: false,
					buttonDenyVisible: false,
					buttonCheckVisible: false,
					buttonSaveEnabled: false,
					finishingEnabled: false,
					buttonCancelRejectionVisible: false,
					sumPolozkyS: 0,
					sumPolozkyH: 0
				});

				

				this.getRouter().getRoute("object").attachPatternMatched(this._onObjectMatched, this);
				this.getRouter().getRoute("objectDisplay").attachPatternMatched(this._onObjectDisplayMatched, this);

				this.setModel(oViewModel, "detailView");
								
				//this.getOwnerComponent().getModel().metadataLoaded().then(this._onMetadataLoaded.bind(this));
			},

			/* =========================================================== */
			/* event handlers                                              */
			/* =========================================================== */

			/**
			 * Event handler when the share by E-Mail button has been clicked
			 * @public
			 */
			onShareEmailPress : function () {
				var oViewModel = this.getModel("detailView");

				sap.m.URLHelper.triggerEmail(
					null,
					oViewModel.getProperty("/shareSendEmailSubject"),
					oViewModel.getProperty("/shareSendEmailMessage")
				);
			},

			/**
			 * Event handler when the share in JAM button has been clicked
			 * @public
			 */
			onShareInJamPress : function () {
				var oViewModel = this.getModel("detailView"),
					oShareDialog = sap.ui.getCore().createComponent({
						name : "sap.collaboration.components.fiori.sharing.dialog",
						settings : {
							object :{
								id : location.href,
								share : oViewModel.getProperty("/shareOnJamTitle")
							}
						}
					});

				oShareDialog.open();
			},


			/* =========================================================== */
			/* begin: internal methods                                     */
			/* =========================================================== */

			/**
			 * Binds the view to the object path and expands the aggregated line items.
			 * @function
			 * @param {sap.ui.base.Event} oEvent pattern match event in route 'object'
			 * @private
			 */
			_onObjectMatched : function (oEvent) {
				
				var sObjectId =  oEvent.getParameter("arguments").objectId;
				var oViewModel = this.getModel("detailView");

				var oQuery = oEvent.getParameter("arguments")["?query"];
				if (oQuery && oQuery.edit === "true") {
					oViewModel.setProperty("/editable", true);					
				} else {
					oViewModel.setProperty("/editable", false);
				}
		
				this.getOwnerComponent().oListSelector.oWhenListLoadingIsDone.then(() => {

					var aForms = this.getView().getModel("Data").getProperty("/Forms");
					if (aForms && aForms.length) {
						var formIndex = aForms.findIndex(o => o.FormGuid === sObjectId);

						if (formIndex === -1) {
							this.getRouter().getTargets().display("detailObjectNotFound");
							return;							
						}

						oViewModel.setProperty("/busy", true);

						this.getModel().metadataLoaded().then( () => {
													
							if (sObjectId !== FormModel.nullGuid) {
								FormModel.getExpandedForm( sObjectId ).then(oForm => {
									this.getView().getModel("Data").setProperty("/Forms/" + formIndex, oForm);
									this._bindView("Data>/Forms/" + formIndex );	
									var oSelectedItem = this.getView().getModel("Data").getProperty("/Forms/" + formIndex + "/FormData");
									var sItem = JSON.stringify(oSelectedItem);
									this.getView().getModel("Data").setProperty("/oldInfo", sItem);
									this.getView().getModel("Data").setProperty("/formIndex", formIndex);
									var oTyp = this.getView().getModel("Data").getProperty("/Forms/" + formIndex + "/FormData/TYP_ZADOSTI");
									if (oTyp) {
										FormModel.getEntitySet("/UESTypeSet", {filters: [new Filter("TypZadosti", FilterOperator.EQ, oTyp)]}).then( UESEntity => {
											if (UESEntity.results[0]) {
												this.getView().getModel("detailView").setProperty("/ZalohaVisible", UESEntity.results[0].Zaloha);
												this.getView().getModel("detailView").setProperty("/UhradaVisible", !UESEntity.results[0].Zaloha || (UESEntity.results[0].Zaloha && !!oForm.FormData.ZALOHA_BELNR));
												this.getView().getModel("detailView").setProperty("/ObjednavkaVisible", UESEntity.results[0].Objednavka);
												this.getView().getModel("detailView").setProperty("/IsEdison", UESEntity.results[0].Edison);
												this.getView().getModel("detailView").setProperty("/IsNotEdison", !UESEntity.results[0].Edison);
												this.getView().getModel("detailView").setProperty("/DodavatelVisible", !UESEntity.results[0].Edison);
												//this.getView().getModel("detailView").setProperty("/ObjednavkaVisible", false);
											}
										});
									} else {
										this.getView().getModel("detailView").setProperty("/ZalohaVisible", false);
										this.getView().getModel("detailView").setProperty("/UhradaVisible", false);
										this.getView().getModel("detailView").setProperty("/ObjednavkaVisible", false);
										this.getView().getModel("detailView").setProperty("/IsEdison", false);
										this.getView().getModel("detailView").setProperty("/IsNotEdison", true);
										this.getView().getModel("detailView").setProperty("/DodavatelVisible", true);										
									}
									this.updateSumPolozky();									
								});
							}
							

						});		
					} else {
						this.getRouter().getTargets().display("detailObjectNotFound");					
					}
					
				}, () => {
					this.getRouter().getTargets().display("detailObjectNotFound");					
				});
								


			},

			_onObjectDisplayMatched : function (oEvent) {
				
				var sObjectId =  oEvent.getParameter("arguments").objectId;
				var oViewModel = this.getModel("detailView");

				this.getOwnerComponent().setApplicationMode("DISPLAY_FORM");
				this.getOwnerComponent().getModel("component").setProperty("/displayFormGuid", sObjectId);

				oViewModel.setProperty("/busy", true);
				this.getModel().metadataLoaded().then( () => {
					FormModel.getExpandedForm( sObjectId ).then(oForm => {
						this.getView().getModel("Data").setProperty("/Forms/0", oForm);
						this._bindView("Data>/Forms/0");	
					});
				});
				
				

			},			

			/**
			 * Binds the view to the object path. Makes sure that detail view displays
			 * a busy indicator while data for the corresponding element binding is loaded.
			 * @function
			 * @param {string} sObjectPath path to the object to be bound to the view.
			 * @private
			 */
			_bindView : function (sObjectPath) {
				// Set busy indicator during view binding
				var oViewModel = this.getModel("detailView");

				// If the view was not bound yet its not busy, only if the binding requests data it is set to busy again
				oViewModel.setProperty("/busy", false);

				if (sObjectPath) {			 
					this.getView().bindElement({
						path : sObjectPath,			
						events: {
							change : this._onBindingChange.bind(this)
						}
					});
				} else {
					this.getView().unbindElement();
				}

				this._refreshButtons();				
				this.setSelectedApprover();
			},
			
			_refreshView: function() {
				var oCtx = this.getView().getBindingContext("Data");
				var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");

				var action = FormModel.getExpandedForm( sFormGuid );

				action.then(oForm => {
					oCtx.getModel().setProperty(oCtx.getPath(), oForm);	
					this._refreshButtons();
				});

				return action;
			},

			_refreshViewFromData: function(oFormData) {
				var oCtx = this.getView().getBindingContext("Data"); 
				oCtx.getModel().setProperty(oCtx.getPath()+"/FormData", FormModel.mapFormData2UI(oFormData.FormDataSet.results));	
				oCtx.getModel().setProperty(oCtx.getPath()+"/ApproverSet", oFormData.ApproverSet.results);	
			},

			_refreshButtons: function() {
				var oViewModel = this.getModel("detailView");
				var oCtx = this.getView().getBindingContext("Data");
				var oForm = {};
				var oPage = this.byId("page");				
				
				if (oCtx) {
					oForm = oCtx.getModel().getProperty( oCtx.getPath());
				}

				var bEditable = oViewModel.getProperty("/editable");
				//var bMyRequests = sap.ui.getCore().getModel("masterView").getProperty("/filters/myRequestsSelected");
				var bMyRequests = this.getOwnerComponent().isAppModeMyRequests();
				var bMyApprovals = this.getOwnerComponent().isAppModeMyApprovals();

				var aActions = oForm.FormActionSet;
				const footer = oPage.getCustomFooterContent();

				footer.forEach(button => {
					if (button.getId().indexOf("actionButton_") !== -1) {
						button.setVisible(false);
					}
				})

				aActions.forEach(action => {
					let button = footer.find(button => button.getId().indexOf("actionButton_"+action.Action) !== -1);
					if (button && action.FormMode === this.getOwnerComponent().getApplicationMode() ) {
						button.setVisible(true);
						button.setText(action.ActionName);
					}
				});

				switch (oForm.Status) {
					case "01": 
						//oViewModel.setProperty("/buttonStartWFVisible", bMyRequests);
						oViewModel.setProperty("/buttonEditVisible", bMyRequests && !bEditable);
						oViewModel.setProperty("/buttonSaveVisible", bMyRequests && bEditable);
						//oViewModel.setProperty("/buttonApproveVisible", false);
						//oViewModel.setProperty("/buttonDenyVisible", false);
						oViewModel.setProperty("/buttonCheckVisible", bMyRequests);		
						break;
						case "0A": 
						//oViewModel.setProperty("/buttonStartWFVisible", bMyRequests);
						oViewModel.setProperty("/buttonEditVisible", bMyRequests && !bEditable);
						oViewModel.setProperty("/buttonSaveVisible", bMyRequests && bEditable);
						//oViewModel.setProperty("/buttonApproveVisible", false);
						//oViewModel.setProperty("/buttonDenyVisible", false);
						oViewModel.setProperty("/buttonCheckVisible", bMyRequests);		
						break;
					case "83": 
						//oViewModel.setProperty("/buttonStartWFVisible", bMyRequests);
						oViewModel.setProperty("/buttonEditVisible", bMyRequests && !bEditable);
						oViewModel.setProperty("/buttonSaveVisible", bMyRequests && bEditable);
						//oViewModel.setProperty("/buttonApproveVisible", false);
						//oViewModel.setProperty("/buttonDenyVisible", false);
						oViewModel.setProperty("/buttonCheckVisible", bMyRequests);
						break;		
					case "81": 
						oViewModel.setProperty("/buttonEditVisible", bMyRequests && !bEditable);
						oViewModel.setProperty("/buttonSaveVisible", bMyRequests && bEditable);
						oViewModel.setProperty("/buttonCheckVisible", bMyRequests);
						break;												
					case "50": 
						//oViewModel.setProperty("/buttonStartWFVisible", false);
						oViewModel.setProperty("/buttonEditVisible", false);
						oViewModel.setProperty("/buttonSaveVisible", false);
						//oViewModel.setProperty("/buttonApproveVisible", bMyApprovals);
						//oViewModel.setProperty("/buttonDenyVisible", bMyApprovals);
						oViewModel.setProperty("/buttonCheckVisible", false);
						break;	
					case "9A": 
						//oViewModel.setProperty("/buttonStartWFVisible", false);
						oViewModel.setProperty("/buttonEditVisible", false);
						oViewModel.setProperty("/buttonSaveVisible", false);
						//oViewModel.setProperty("/buttonApproveVisible", false);
						//oViewModel.setProperty("/buttonDenyVisible", false);
						oViewModel.setProperty("/buttonCheckVisible", false);
						break;	
					case "9B": 
						//oViewModel.setProperty("/buttonStartWFVisible", bMyRequests);
						oViewModel.setProperty("/buttonEditVisible", bMyRequests && !bEditable);
						oViewModel.setProperty("/buttonSaveVisible", bMyRequests && bEditable);
						//oViewModel.setProperty("/buttonApproveVisible", false);
						//oViewModel.setProperty("/buttonDenyVisible", false);
						oViewModel.setProperty("/buttonCheckVisible", bMyRequests);
						break;	
					case "9C": 
						//oViewModel.setProperty("/buttonStartWFVisible", bMyRequests);
						oViewModel.setProperty("/buttonEditVisible", bMyRequests && !bEditable);
						oViewModel.setProperty("/buttonSaveVisible", bMyRequests && bEditable);
						//oViewModel.setProperty("/buttonApproveVisible", false);
						//oViewModel.setProperty("/buttonDenyVisible", false);
						oViewModel.setProperty("/buttonCheckVisible", bMyRequests);
						break;							
					case "9Y": 
						//oViewModel.setProperty("/buttonStartWFVisible", bMyRequests);
						oViewModel.setProperty("/buttonEditVisible", bMyRequests && !bEditable);
						oViewModel.setProperty("/buttonSaveVisible", bMyRequests && bEditable);
						//oViewModel.setProperty("/buttonApproveVisible", false);
						//oViewModel.setProperty("/buttonDenyVisible", false);
						oViewModel.setProperty("/buttonCheckVisible", bMyRequests);
						break;							
					case "9Z": 
						//oViewModel.setProperty("/buttonStartWFVisible", false);
						oViewModel.setProperty("/buttonEditVisible", false);
						oViewModel.setProperty("/buttonSaveVisible", false);
						//oViewModel.setProperty("/buttonApproveVisible", false);
						//oViewModel.setProperty("/buttonDenyVisible", false);
						oViewModel.setProperty("/buttonCheckVisible", false);
						break;
					case "03": 
						//oViewModel.setProperty("/buttonStartWFVisible", bMyRequests);
						oViewModel.setProperty("/buttonEditVisible", bMyRequests && !bEditable);
						oViewModel.setProperty("/buttonSaveVisible", bMyRequests && bEditable);
						//oViewModel.setProperty("/buttonApproveVisible", false);
						//oViewModel.setProperty("/buttonDenyVisible", false);
						oViewModel.setProperty("/buttonCheckVisible", bMyRequests);			
						break;				
					case "00":
						oViewModel.setProperty("/buttonStartWFVisible", false);
						oViewModel.setProperty("/buttonEditVisible", false);
						oViewModel.setProperty("/buttonSaveVisible", false);
						oViewModel.setProperty("/buttonApproveVisible", bMyApprovals);
						oViewModel.setProperty("/buttonDenyVisible", bMyApprovals);
						oViewModel.setProperty("/buttonCheckVisible", false);	
						break;
					default:
						oViewModel.setProperty("/buttonStartWFVisible", false);
						oViewModel.setProperty("/buttonEditVisible", false);
						oViewModel.setProperty("/buttonSaveVisible", false);
						oViewModel.setProperty("/buttonApproveVisible", false);
						oViewModel.setProperty("/buttonDenyVisible", false);		
						oViewModel.setProperty("/buttonCheckVisible", false);

				}


			},

			_onBindingChange : function () {
				var oView = this.getView(),
					oElementBinding = oView.getElementBinding("Data");

				// No data for the binding
				if (!oElementBinding || !oElementBinding.getBoundContext()) {
					this.getRouter().getTargets().display("detailObjectNotFound");
					// if object could not be found, the selection in the master list
					// does not make sense anymore.
					this.getOwnerComponent().oListSelector.clearMasterListSelection();
					return;
				}

				var sPath = oElementBinding.getPath(),
					oResourceBundle = this.getResourceBundle(),
					oObject = oElementBinding.getModel().getObject(sPath),

					sObjectId = oObject.FormGuid,
					sObjectName = oObject.Title,
					oViewModel = this.getModel("detailView");

				this.getOwnerComponent().oListSelector.selectAListItem(sPath);

				oViewModel.setProperty("/saveAsTileTitle",oResourceBundle.getText("shareSaveTileAppTitle", [sObjectName]));
				oViewModel.setProperty("/shareOnJamTitle", sObjectName);
				oViewModel.setProperty("/shareSendEmailSubject",
					oResourceBundle.getText("shareSendEmailObjectSubject", [sObjectId]));
				oViewModel.setProperty("/shareSendEmailMessage",
					oResourceBundle.getText("shareSendEmailObjectMessage", [sObjectName, sObjectId, location.href]));
				
				var aApprovers = oElementBinding.getModel().getObject(sPath + "/Approvers");
				if (!aApprovers || aApprovers.length === 0 ) {
					oElementBinding.getModel().setProperty("/paragraphVisible", true);
				} else {
					
				}

				
			},

			_onMetadataLoaded : function () {
				// Store original busy indicator delay for the detail view
				var iOriginalViewBusyDelay = this.getView().getBusyIndicatorDelay(),
					oViewModel = this.getModel("detailView");

				// Make sure busy indicator is displayed immediately when
				// detail view is displayed for the first time
				oViewModel.setProperty("/delay", 0);

				// Binding the view will set it to not busy - so the view is always busy if it is not bound
				oViewModel.setProperty("/busy", true);
				// Restore original busy indicator delay for the detail view
				oViewModel.setProperty("/delay", iOriginalViewBusyDelay);

			},
			
			_onTabSelect: function(oEvent) {
				if (oEvent.getParameter("key") === "iconTabBarFilterData") {
					this.getView().getModel("Data").refresh(true);
					this.updateSumPolozky();
				}
			},

			setBusy: function(bBusy) {
				var oViewModel = this.getModel("detailView");
				oViewModel.setProperty("/busy", bBusy);
			},

			onInputValueChanged: function(oEvent) {
				var oSource = oEvent.getSource();
				var newValue = oEvent.getParameter("newValue");
				var oModel = this.getView().getModel("Data");
				var sFormDataPath = oSource.getBindingContext("Data").getPath()+"/FormData";				
				var sId = oSource.getId();

				if (sId.indexOf("idInputIBAN") !== -1 && newValue) { 
					newValue = newValue.replace(/[\s\-\_]+/g, ''); 
					oSource.setValue(newValue);
					oModel.setProperty(sFormDataPath + "/IBAN", newValue);
				}
				
				if (!newValue) {
					if (sId.indexOf("idInputZadatelPernr") !== -1) {
						oModel.setProperty(sFormDataPath+"/ZADATEL_OSOBA", "");
					} else if (sId.indexOf("idInputKostl") !== -1) {
						oModel.setProperty(sFormDataPath+"/KOSTL_TEXT", "");
					} else if (sId.indexOf("idInputAufnr") !== -1) {
						oModel.setProperty(sFormDataPath+"/AUFNR_TEXT", "");
					} else if (sId.indexOf("idInputPspnr") !== -1) {
						oModel.setProperty(sFormDataPath+"/PSP_TEXT", "");
					} else if (sId.indexOf("idInputParafistaPernr") !== -1) {
						oModel.setProperty(sFormDataPath+"/PARAFISTA_OSOBA", "");
					} else if (sId.indexOf("idInputParafistaUname") !== -1) {
						oModel.setProperty(sFormDataPath+"/PARAFISTA_OSOBA", "");
					} else if (sId.indexOf("idInputDodavatelUname") !== -1) {
						oModel.setProperty(sFormDataPath+"/DODAVATEL", "");
					} else if (sId.indexOf("idInputDodavatelUname") !== -1) {
						oModel.setProperty(sFormDataPath+"/DODAVATEL", "");
					} else if (sId.indexOf("idInputWrbtr") !== -1) {
						oModel.setProperty(sFormDataPath+"/WRBTR", 0);
					} else if (sId.indexOf("idSelectUESType") !== -1) {
						var oTyp = oSource.getSelectedKey();
						var sZalohaBelnr = oModel.getProperty(sFormDataPath+"/ZALOHA_BELNR");
						if (oTyp) {
							FormModel.getEntitySet("/UESTypeSet", {filters: [new Filter("TypZadosti", FilterOperator.EQ, oTyp)]}).then( UESEntity => {
								this.getView().getModel("detailView").setProperty("/ZalohaVisible", UESEntity.results[0].Zaloha);
								this.getView().getModel("detailView").setProperty("/UhradaVisible", !UESEntity.results[0].Zaloha || (UESEntity.results[0].Zaloha && !!sZalohaBelnr));
								this.getView().getModel("detailView").setProperty("/ObjednavkaVisible", UESEntity.results[0].Objednavka);		
								this.getView().getModel("detailView").setProperty("/IsEdison", UESEntity.results[0].Edison);
								this.getView().getModel("detailView").setProperty("/IsNotEdison", !UESEntity.results[0].Edison);
								this.getView().getModel("detailView").setProperty("/DodavatelVisible", !UESEntity.results[0].Edison);								
								//this.getView().getModel("detailView").setProperty("/ObjednavkaVisible", false);					
								this.onInputValueSubmit();									
							});							
						} else {
							this.getView().getModel("detailView").setProperty("/ZalohaVisible", false);							
							this.getView().getModel("detailView").setProperty("/UhradaVisible", false);
							this.getView().getModel("detailView").setProperty("/ObjednavkaVisible", false);
							this.getView().getModel("detailView").setProperty("/IsEdison", false);
							this.getView().getModel("detailView").setProperty("/IsNotEdison", true);
							this.getView().getModel("detailView").setProperty("/DodavatelVisible", true);								
							this.onInputValueSubmit();			
						}

				
					}else if (sId.indexOf("idEmailRecipient") !== -1) {
						oModel.setProperty(sFormDataPath+"/EMAIL_RECIPIENT", "");
						oModel.setProperty(sFormDataPath+"/EMAIL_RECIPIENT_OSOBA", "");
					}
				}

			},

			onInputValueSubmit: function(oEvent) {		
				//var oSource = oEvent.getSource();
				//var newValue = oEvent.getParameter("newValue");				
				//var oModel = this.getView().getModel("Data");
				//var sFormDataPath = oSource.getBindingContext("Data").getPath()+"/FormData";				
				//var sId = oSource.getId();


				var oCtx = this.getView().getBindingContext("Data");
				FormModel.validateFormInputs( oCtx.getModel().getProperty( oCtx.getPath())).then( (newData) => {
					oCtx.getModel().setProperty( oCtx.getPath()+"/FormData", newData.FormData);
				});

				/*
				try {
					var oSource = oEvent.getSource();	
					var oTyp = oSource.getSelectedKey();

					if (oTyp) {
						FormModel.getEntitySet("/UESTypeSet", {filters: [new Filter("TypZadosti", FilterOperator.EQ, oTyp)]}).then( UESEntity => {
							this.getView().getModel("detailView").setProperty("/ZalohaVisible", UESEntity.results[0].Zaloha);
						});
					} else {
						this.getView().getModel("detailView").setProperty("/ZalohaVisible", false);
					}
				} catch (err) {
					console.error(err);
				}
					*/
				
			},

			onPayDateCalendarPick: function(oEvent) {				
				var oCtx = this.getView().getBindingContext("Data");
				this.onInputValueSubmit(oEvent);
			},			

			onInputValueHelpRequest: function(oEvent) {

				var oSource = oEvent.getSource();
				var oModel = this.getView().getModel("Data");
				var sFormDataPath = oSource.getBindingContext("Data").getPath()+"/FormData/";

				try {
					if (this._selectDialog) {
						this._selectDialog.destroy();
						delete this._selectDialog; 
					}
				} catch (err) {}

				const rb = this.getView().getModel("i18n").getResourceBundle();
				if (oSource.getId().indexOf("idInputZadatelPernr") !== -1) {
					if (!this._selectDialog) {
						this._selectDialog = new SelectTableODataDialog(this.getView(), rb.getText("Osoba"), "PERNR", [
							{header: rb.getText("Pernr"), width: "10em"},
							{header: rb.getText("Osoba")},
							{header: rb.getText("Nákl_středisko"), width: "10em"},
							{header: rb.getText("NS_text")}

						]).setFilters([new Filter( 'Param2', FilterOperator.EQ, oModel.getProperty(sFormDataPath+"ZADATEL_UNAME"))]);
					}
				} else if (oSource.getId().indexOf("Pernr") !== -1) {
					if (!this._selectDialog) {
						this._selectDialog = new SelectTableODataDialog(this.getView(), rb.getText("Osoba"), "PERNR", [
							{header: rb.getText("Pernr"), width: "10em"},
							{header: rb.getText("Osoba")},
							{header: rb.getText("Nákl_středisko"), width: "10em"},
							{header: rb.getText("NS_text")}

						]);
					}
				} else if (oSource.getId().indexOf("idInputKostl") !== -1) {
					if (!this._selectDialog) {
						this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("NS"), "KOSTL");
					}
				} else if (oSource.getId().indexOf("idInputAufnr") !== -1) {
					if (!this._selectDialog) {
						this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("Zdroj"), "AUFNR");
					}
				} else if (oSource.getId().indexOf("idInputPspnr") !== -1) {
					if (!this._selectDialog) {
						this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("Prvek"), "PSPNR");
					}
				} else if (oSource.getId().indexOf("idInputWaers") !== -1) {
					if (!this._selectDialog) {
						this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("Měna"), "WAERS");
					}
				} else if (oSource.getId().indexOf("idInputParafistaUname") !== -1) {
					if (!this._selectDialog) {				
						this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("User"), "UNAME");
					}
				} 
				else if (oSource.getId().indexOf("idInputParafista2Uname") !== -1) {
					if (!this._selectDialog) {				
						this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("User"), "UNAME");
					}
				}
				else if (oSource.getId().indexOf("idInputDodavatelUname") !== -1) {
					if (!this._selectDialog) {
						this._selectDialog = new SelectTableODataDialog(this.getView(), rb.getText("Dodavatel"), "LIF_ACC", [
							{header: rb.getText("Supplier_No"), width: "10em"},
							{header: rb.getText("Dodavatel")},
							{header: rb.getText("CRN_Birth"), width: "20em"},
							{header: rb.getText("Bank_account")},
							{header: rb.getText("IBAN")}

						]);
					}
				}
				else if (oSource.getId().indexOf("idInputLand1") !== -1) {
					if (!this._selectDialog) {				
						this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("Stát"), "LAND1");
					}
				}								
				else if (oSource.getId().indexOf("idInputEbeln") !== -1) {
					if (!this._selectDialog) {
						let aFilters = [];
						let sZadatelPernr = oModel.getProperty( sFormDataPath+"ZADATEL_PERNR" );
						if (sZadatelPernr) {
							aFilters.push(new Filter("Param1", "EQ", sZadatelPernr));
						}

						this._selectDialog = new SelectTableODataDialog(this.getView(), rb.getText("Objednávka"), "EBELN", [
							{header: "Č.obj.", width: "10em"},
							{header: "Č.dodavatele"},
							{header: "Součást"},
							{header: "Dodavatel"},
							{header: "Datum obj."}
						], 
						//null, //no selection fields
						[	{label: "Č.obj.", property: "Value", operator: "EQ", value: oModel.getProperty( sFormDataPath+"EBELN" )}, 
							{label: "Č.dodavatele", property: "Description", operator: "EQ", value: oModel.getProperty( sFormDataPath+"LIFNR" )},
							{label: "Dodavatel", property: "Param2", operator: "Contains", value: ""},
							{label: "Datum obj.", property: "Param3", operator: "GT", dateValue: null, type: "D"}

						],
						aFilters
						);
					}
				}else if (oSource.getId().indexOf("idEmailRecipient") !== -1) {
					if (!this._selectDialog) {				
						this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("User"), "UNAME");
					}
				} 

				this._selectDialog
					.setMultiSelect(false)
					.select()
					.done(oSelection => {  
						let sPath = oSource.getBindingContext("Data").getPath();
						if (oSource.getId().indexOf("idInputZadatelPernr") !== -1) {
							oModel.setProperty( sPath+"/FormData/ZADATEL_PERNR", oSelection.Value);
							oModel.setProperty( sPath+"/FormData/ZADATEL_OSOBA", oSelection.Description);
						} else if (oSource.getId().indexOf("idInputParafistaPernr") !== -1) {
							oModel.setProperty( sPath+"/FormData/PARAFISTA_PERNR", oSelection.Value);
							oModel.setProperty( sPath+"/FormData/PARAFISTA_OSOBA", oSelection.Description);
						} else if (oSource.getId().indexOf("idInputParafistaUname") !== -1) {
							oModel.setProperty( sPath+"/FormData/PARAFISTA_UNAME", oSelection.Value);
							oModel.setProperty( sPath+"/FormData/PARAFISTA_OSOBA", oSelection.Description);							
						} 
						else if (oSource.getId().indexOf("idInputParafista2Pernr") !== -1) {
							oModel.setProperty( sPath+"/FormData/PARAFISTA2_PERNR", oSelection.Value);
							oModel.setProperty( sPath+"/FormData/PARAFISTA2_OSOBA", oSelection.Description);
						} else if (oSource.getId().indexOf("idInputParafista2Uname") !== -1) {
							oModel.setProperty( sPath+"/FormData/PARAFISTA2_UNAME", oSelection.Value);
							oModel.setProperty( sPath+"/FormData/PARAFISTA2_OSOBA", oSelection.Description);
														
						}else if (oSource.getId().indexOf("idInputKostl") !== -1) {
							oModel.setProperty( sPath+"/FormData/KOSTL", oSelection.Value);
							oModel.setProperty( sPath+"/FormData/KOSTL_TEXT", oSelection.Description);
						} else if (oSource.getId().indexOf("idInputAufnr") !== -1) {
							oModel.setProperty( sPath+"/FormData/AUFNR", oSelection.Value);
							oModel.setProperty( sPath+"/FormData/AUFNR_TEXT", oSelection.Description);							
						} else if (oSource.getId().indexOf("idInputPspnr") !== -1) {
							oModel.setProperty( sPath+"/FormData/PSPNR", oSelection.Title);
							oModel.setProperty( sPath+"/FormData/PSP_TEXT", oSelection.Description);							
						} else if (oSource.getId().indexOf("idInputWaers") !== -1) {
							oModel.setProperty( sPath+"/FormData/WAERS", oSelection.Title);
						} else if (oSource.getId().indexOf("idInputDodavatelUname") !== -1) {
							if (!oModel.getProperty(sPath+"/FormData/DODAVATEL/0")) {
								oModel.setProperty(sPath+"/FormData/DODAVATEL", [{}]);
							}

							let sPathVendor = sPath+"/FormData/DODAVATEL/0";

							oModel.setProperty( sPath+"/FormData/LIFNR", oSelection.Title);
							oModel.setProperty( sPathVendor +"/LIFNR", oSelection.Title);
							oModel.setProperty( sPathVendor +"/NAME1", oSelection.Description);

							let bank = oSelection.Param2.split("/");

							oModel.setProperty( sPathVendor+"/BANKS", bank[0]);
							oModel.setProperty( sPathVendor+"/BANKL", bank[1]);
							oModel.setProperty( sPathVendor+"/BANKN", bank[2]);

							oModel.setProperty( sPathVendor+"/IBAN", oSelection.Param3);

						} else if (oSource.getId().indexOf("idInputLand1") !== -1) {
							oModel.setProperty( sPath+"/FormData/DODAVATEL/0/LAND1", oSelection.Value);
							
						} else if (oSource.getId().indexOf("idInputEbeln") !== -1) {
							oModel.setProperty( sPath+"/FormData/EBELN", oSelection.Value);
							oModel.setProperty( sPath+"/FormData/LIFNR", oSelection.Description);

							/*
							FormModel.getEntitySet("/ValueHelpSet", {
								filters: [new Filter( 'HelpId', FilterOperator.EQ, "LIFNR")
							})

							this.getView().getModel().read("/ValueHelpSet", {
								filters: 
							})

							path: '/ValueHelpSet',
							filters: [new Filter( 'HelpId', FilterOperator.EQ, this._sHelpId), ...this._aFilters, ...aSelectionFieldFilters],                    
							parameters: {                
								custom: {
									//search: oEvent.getParameter("value")
									search: oEvent.getParameter("query")
								}
							
							},
							*/

						}else if (oSource.getId().indexOf("idEmailRecipient") !== -1) {
							oModel.setProperty( sPath+"/FormData/EMAIL_RECIPIENT", oSelection.Value);
							oModel.setProperty( sPath+"/FormData/EMAIL_RECIPIENT_OSOBA", oSelection.Description);							
						}


						//oSource.fireLiveChange();
						this.onInputValueSubmit();
					 })
					.always(() => {
						this._selectDialog.destroy();
						delete this._selectDialog;                    
					});             
					

			},

			executePostDocFile: function(sFormGuid, oAtta, callback ) {
				var oViewModel = this.getView().getModel("detailView");
				const oModel = this.getView().getModel();
				
				oViewModel.setProperty("/busy", true);

				try {
					fetch(oModel.sServiceUrl + "/AttachmentSet", {
						method: "POST",						
						headers: {
							"Content-Type": "application/octet-stream;base64",
							"form-guid": sFormGuid,
							"doc-line-id" : oAtta.LineId,
							"doc-filename": encodeURIComponent(oAtta.Filename),
							"x-csrf-token": oModel.getSecurityToken(),
							"accept": "application/json"
						},

						body: oAtta.File

					}).then(r => r.json()).then(j => {
						oViewModel.setProperty("/busy", false);
						callback(j);
					})
				} catch(e) {
					oViewModel.setProperty("/busy", false);
					console.log(e);
				} 
			},			

			onAddAttachmentPress: function(oEvent) {
				var oCtx = this.getView().getBindingContext("Data");
				var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");			
				var oForm = oCtx.getObject();				

				let input = document.createElement('input');
				input.type = 'file';
				input.onchange = _ => {
			  		let files = Array.from(input.files);
					if (files.length>0) {
						this.executePostDocFile(this.fromGuid(sFormGuid), {
							Filename: files[0].name,
							File: files[0]
						}, (data) => {
							console.log(data);		
							FormModel.getAttachments(sFormGuid).then((result)=>{
								oCtx.getModel().setProperty(oCtx.getPath()+"/AttachmentSet", result);	
								oCtx.getModel().refresh(true);
							});					
							
						});						
					}
				};
				input.click();				
			},


			onAttachmentPress: function(oEvent) {
				var oViewModel = this.getView().getModel("detailView");
				var oCtx = this.getView().getBindingContext("Data");
				var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");
				var sFormNumber = oCtx.getModel().getProperty( oCtx.getPath()+"/FormNumber");

				var oItemCtx = oEvent.getSource().getBindingContext("Data");
				var oAtta = oItemCtx.getModel().getProperty(oItemCtx.getPath());

				if (oAtta.Generate) {
					this.executeGeneratePdf(sFormGuid, sFormNumber, oAtta);
				} else if (oAtta.FileId) {
					this.executeGetFile(sFormGuid, sFormNumber, oAtta);
				}
			},			

			executeGeneratePdf: function(sFormGuid, sFormNumber, oAtta) {
				var oViewModel = this.getView().getModel("detailView");

				function fSuccess(oData, response) {
					oViewModel.setProperty("/busy", false);
					var sError = oData.ActionGeneratePdf.Error;
					if (!sError) {
						var pdfWindow = window.open("");
						pdfWindow.document.write(
							"<title>PZ "+sFormNumber+"</title>" +
							"<iframe width='100%' height='100%' src='data:application/pdf;base64, " +
							encodeURI(oData.ActionGeneratePdf.Content) + "'></iframe>"
						)						

					} else {
						sap.m.MessageBox.error(sError);						
					}
				}
				
				function fError(oError) {
					oViewModel.setProperty("/busy", false);
                	var sDetail = $(oError.response.body).find('message').first().text();
                	sap.m.MessageBox.error(sDetail);
				}

				oViewModel.setProperty("/busy", true);
				this.getView().getModel().callFunction("/ActionGeneratePdf", {
					method: "GET",
					success: fSuccess,
					error: fError,
					urlParameters: {
						FormGuid: sFormGuid
					}
				});				
			},

			executeGetFile: function(sFormGuid, sFormNumber, oAtta) {
				var oViewModel = this.getView().getModel("detailView");
								
				const b64toBlob = (b64Data, contentType='', sliceSize=512) => {
				  const byteCharacters = atob(b64Data);
				  const byteArrays = [];
				
				  for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
					const slice = byteCharacters.slice(offset, offset + sliceSize);
				
					const byteNumbers = new Array(slice.length);
					for (let i = 0; i < slice.length; i++) {
					  byteNumbers[i] = slice.charCodeAt(i);
					}
				
					const byteArray = new Uint8Array(byteNumbers);
					byteArrays.push(byteArray);
				  }
				
				  const blob = new Blob(byteArrays, {type: contentType});
				  return blob;
				}						

				function fSuccess(oData, response) {
					oViewModel.setProperty("/busy", false);
					var sError = oData.ActionGetFile.Error;
					if (!sError) {

						if (oAtta.Title.indexOf(".pdf") !== -1) {
							const blob = b64toBlob(oData.ActionGetFile.Content, "application/pdf");
							const url = URL.createObjectURL(blob);						  

							var a = document.createElement('A');
							a.href = url;
							a.download = oAtta.Title;
							document.body.appendChild(a);
							a.click();
							document.body.removeChild(a);							

						} else {
							const blob = b64toBlob(oData.ActionGetFile.Content, "application/octet-stream");
							const url = URL.createObjectURL(blob);						  
						
							var a = document.createElement('A');
							a.href = url;
							a.download = oAtta.Title;
							document.body.appendChild(a);
							a.click();
							document.body.removeChild(a);	
						
						}						

					} else {
						sap.m.MessageBox.error(sError);						
					}
				}
				
				function fError(oError) {
					oViewModel.setProperty("/busy", false);
                	var sDetail = $(oError.response.body).find('message').first().text();
                	sap.m.MessageBox.error(sDetail);
				}

				oViewModel.setProperty("/busy", true);
				this.getView().getModel().callFunction("/ActionGetFile", {
					method: "GET",
					success: fSuccess,
					error: fError,
					urlParameters: {
						FormGuid: sFormGuid,
						FileId: oAtta.FileId,
						ApplicationId: oAtta.ApplicationId
					}
				});				
			},			
			
			readExcelFromAttachment: function(sFormGuid, sFormNumber, oAtta) {
				var oViewModel = this.getView().getModel("detailView");
				var cells = new $.Deferred();
				var oCtx = this.getView().getBindingContext("Data");
				var oForm = oCtx.getObject();

				console.log(oForm);
								
				const b64toBlob = (b64Data, contentType='', sliceSize=512) => {
				  const byteCharacters = atob(b64Data);
				  const byteArrays = [];
				
				  for (let offset = 0; offset < byteCharacters.length; offset += sliceSize) {
					const slice = byteCharacters.slice(offset, offset + sliceSize);
				
					const byteNumbers = new Array(slice.length);
					for (let i = 0; i < slice.length; i++) {
					  byteNumbers[i] = slice.charCodeAt(i);
					}
				
					const byteArray = new Uint8Array(byteNumbers);
					byteArrays.push(byteArray);
				  }
				
				  const blob = new Blob(byteArrays, {type: contentType});
				  return blob;
				}						

				let fSuccess = (oData, response) => {
					var sError = oData.ActionGetFile.Error;
					if (!sError) {
						if (oAtta.Title.indexOf(".xls") !== -1) {
							//import("../utils/read-excel-file.min.js").then(()=>{
								if (oForm.FormData.TYP_ZADOSTI === "02") { //rezie
									readXlsxFile(b64toBlob(oData.ActionGetFile.Content), { sheet: 'SAP' }).then((rows) => {
										console.log(rows);
										cells.resolve(rows);
									})
								}
							//});							
						} 
					} else {
						cells.reject(sError);					
					}
				}
				
				function fError(oError) {
					cells.reject(oError);
				}

				this.getView().getModel().callFunction("/ActionGetFile", {
					method: "GET",
					success: fSuccess,
					error: fError,
					urlParameters: {
						FormGuid: sFormGuid,
						FileId: oAtta.FileId,
						ApplicationId: oAtta.ApplicationId
					}
				});		
				
				return cells;
			},	

			onAttachmentDeletePress: async function(oEvent) {
				var oItemCtx = oEvent.getSource().getBindingContext("Data");
				return await this._deleteAttachment(oItemCtx);
			},

			_deleteAttachment: async function(oItemCtx) {
				var oViewModel = this.getView().getModel("detailView");
				var oCtx = this.getView().getBindingContext("Data");
				var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");
				var oDoc = oItemCtx.getModel().getProperty(oItemCtx.getPath());
				var result = new $.Deferred();

				oViewModel.setProperty("/busy", true);
				FormModel.deleteEntity("AttachmentSet", {
					ApplicationId: 	oDoc.ApplicationId,
					FileId: oDoc.FileId,
					FormGuid: sFormGuid
				}).done((oResult) => {

					FormModel.getAttachments(sFormGuid).then((aAttachments)=>{
						oViewModel.setProperty("/busy", false);
						oCtx.getModel().setProperty(oCtx.getPath()+"/AttachmentSet", aAttachments);	
						oCtx.getModel().refresh(true);
						result.resolve();
					});	

				}).fail((err)=>{
					oViewModel.setProperty("/busy", false);
					result.reject(err);
				});

				return result;
			},			
			
			onActionApprove: function() {
				var that = this;
				var oViewModel = this.getView().getModel("detailView");
				var i18n = this.getView().getModel("i18n").getResourceBundle();

				function fSuccess(oData, response) {					
					var sError = oData.ActionApprove.Error;

					window.setTimeout(()=> {
						that.setBusy(false);
						if (!sError) {					
							sap.m.MessageToast.show(i18n.getText("msg_approve_success"));
							that.getRouter().navTo("master");
						} else {
							sap.m.MessageBox.error(sError);						
						}
					}, 2000);

				}
				
				function fError(oError) {
					that.setBusy(false);
                	var sDetail = $(oError.response.body).find('message').first().text();
                	sap.m.MessageBox.error(sDetail);
				}
				
				function fAfterFunction(that, sTextAreaContent) {
					var oCtx = that.getView().getBindingContext("Data");
					var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");
					
					that.setBusy(true);
					that.getView().getModel().callFunction("/ActionApprove", {
						method: "POST",
						success: fSuccess,
						error: fError,
						urlParameters: {
							FormGuid: sFormGuid,
							Comment: sTextAreaContent 
						}
					});
				}
				
				this.openCommentaryDialog(this, "title_approve", false, true, "msg_approve_confirmation1", "placeholder1", fAfterFunction);
				
			},
			
			onActionReject: function() {
				var that = this;
				var oViewModel = this.getView().getModel("detailView");
				var i18n = this.getView().getModel("i18n").getResourceBundle();

				function fSuccess(oData, response) {
					var sError = oData.ActionDeny.Error;

					window.setTimeout(()=> {
						that.setBusy(false);
						if (!sError) {
							sap.m.MessageToast.show(i18n.getText("msg_reject_success"));
							that.getRouter().navTo("master");
						} else {
							sap.m.MessageBox.error(sError);						
						}
					}, 2000);
				}
				
				function fError(oError) {
					that.setBusy(false);
                	var sDetail = $(oError.response.body).find('message').first().text();
                	sap.m.MessageBox.error(sDetail);
				}
				
				function fAfterFunction(that, sTextAreaContent) {
					var oCtx = that.getView().getBindingContext("Data");
					var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");

					that.setBusy(true);
					that.getView().getModel().callFunction("/ActionDeny", {
						method: "POST",
						success: fSuccess,
						error: fError,
						urlParameters: {
							FormGuid: sFormGuid,
							Comment: sTextAreaContent 
						}
					});
				}
				
				this.openCommentaryDialog(this, "title_reject", true, true, "msg_reject_confirmation1", "placeholder2", fAfterFunction);
				this.setSelectedApprover();		
			},

			onAction_REJECT_OWN: function() {
				var that = this;
				var oViewModel = this.getView().getModel("detailView");
				var i18n = this.getView().getModel("i18n").getResourceBundle();

				function fSuccess(oData, response) {
					var sError = oData.ActionGenericDecision.Error;

					window.setTimeout(()=> {
						that.setBusy(false);
						if (!sError) {
							sap.m.MessageToast.show(i18n.getText("msg_reject_success"));
							that.getRouter().navTo("master");
						} else {
							sap.m.MessageBox.error(sError);						
						}
					}, 2000);
				}
				
				function fError(oError) {
					that.setBusy(false);
                	var sDetail = $(oError.response.body).find('message').first().text();
                	sap.m.MessageBox.error(sDetail);
				}
				
				function fAfterFunction(that, sTextAreaContent) {
					var oCtx = that.getView().getBindingContext("Data");
					var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");

					that.setBusy(true);
					that.getView().getModel().callFunction("/ActionGenericDecision", {
						method: "POST",
						success: fSuccess,
						error: fError,
						urlParameters: {
							FormGuid: sFormGuid,
							Action: 'REJECT_OWN',
							Comment: sTextAreaContent
						}
					});
				}
				
				this.openCommentaryDialog(this, "title_reject", true, true, "msg_reject_confirmation1", "placeholder2", fAfterFunction);
				this.setSelectedApprover();		
			},

			onAction_RETURN_ZADATEL: function() {
				var that = this;
				var oViewModel = this.getView().getModel("detailView");
				var i18n = this.getView().getModel("i18n").getResourceBundle();

				function fSuccess(oData, response) {
					var sError = oData.ActionGenericDecision.Error;

					window.setTimeout(()=> {
						that.setBusy(false);
						if (!sError) {
							sap.m.MessageToast.show(i18n.getText("msg_return_success"));
							that.getRouter().navTo("master");
						} else {
							sap.m.MessageBox.error(sError);						
						}
					}, 2000);
				}
				
				function fError(oError) {
					that.setBusy(false);
                	var sDetail = $(oError.response.body).find('message').first().text();
                	sap.m.MessageBox.error(sDetail);
				}
				
				function fAfterFunction(that, sTextAreaContent) {
					var oCtx = that.getView().getBindingContext("Data");
					var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");

					that.setBusy(true);
					that.getView().getModel().callFunction("/ActionGenericDecision", {
						method: "POST",
						success: fSuccess,
						error: fError,
						urlParameters: {
							FormGuid: sFormGuid,
							Action: 'RETURN_ZADATEL',
							Comment: sTextAreaContent							
						}
					});
				}
				
				this.openCommentaryDialog(this, "title_return", true, true, "msg_return_confirmation1", "placeholder4", fAfterFunction);								
			},		
			
			onAction_RETURN_ONESTEP: function() {
				var that = this;
				var oViewModel = this.getView().getModel("detailView");
				var i18n = this.getView().getModel("i18n").getResourceBundle();

				function fSuccess(oData, response) {
					var sError = oData.ActionGenericDecision.Error;

					window.setTimeout(()=> {
						that.setBusy(false);
						if (!sError) {
							sap.m.MessageToast.show(i18n.getText("msg_return_success"));
							that.getRouter().navTo("master");
						} else {
							sap.m.MessageBox.error(sError);						
						}
					}, 2000);
				}
				
				function fError(oError) {
					that.setBusy(false);
                	var sDetail = $(oError.response.body).find('message').first().text();
                	sap.m.MessageBox.error(sDetail);
				}
				
				function fAfterFunction(that, sTextAreaContent) {
					var oCtx = that.getView().getBindingContext("Data");
					var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");

					that.setBusy(true);
					that.getView().getModel().callFunction("/ActionGenericDecision", {
						method: "POST",
						success: fSuccess,
						error: fError,
						urlParameters: {
							FormGuid: sFormGuid,
							Action: 'RETURN_ONESTEP',
							Comment: sTextAreaContent							
						}
					});
				}
				
				this.openCommentaryDialog(this, "title_return", true, true, "msg_return_confirmation1", "placeholder4", fAfterFunction);								
			},		
			
			onAction_PAYMENT: function() {
				var that = this;
				var oViewModel = this.getView().getModel("detailView");
				var i18n = this.getView().getModel("i18n").getResourceBundle();

				function fSuccess(oData, response) {
					var sError = oData.ActionGenericDecision.Error;

					window.setTimeout(()=> {
						that.setBusy(false);
						if (!sError) {
							sap.m.MessageToast.show(i18n.getText("msg_payment_success"));
							that.getRouter().navTo("master");
						} else {
							sap.m.MessageBox.error(sError);						
						}
					}, 2000);
				}
				
				function fError(oError) {
					that.setBusy(false);
                	var sDetail = $(oError.response.body).find('message').first().text();
                	sap.m.MessageBox.error(sDetail);
				}
				
				function fAfterFunction(that, sTextAreaContent) {
					var oCtx = that.getView().getBindingContext("Data");
					var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");

					that.setBusy(true);
					that.getView().getModel().callFunction("/ActionGenericDecision", {
						method: "POST",
						success: fSuccess,
						error: fError,
						urlParameters: {
							FormGuid: sFormGuid,
							Action: 'PAYMENT',
							Comment: sTextAreaContent							
						}
					});
				}
				
				this.openCommentaryDialog(this, "title_payment", false, true, "msg_payment_confirmation1", "placeholder5", fAfterFunction);								
			},		
			
			onAction_QUERY: function() {
				var that = this;
				var oViewModel = this.getView().getModel("detailView");
				var i18n = this.getView().getModel("i18n").getResourceBundle();

				function fSuccess(oData, response) {
					var sError = oData.ActionGenericDecision.Error;

					window.setTimeout(()=> {
						that.setBusy(false);
						if (!sError) {
							sap.m.MessageToast.show(i18n.getText("msg_payment_success"));
							that.getRouter().navTo("master");
						} else {
							sap.m.MessageBox.error(sError);						
						}
					}, 2000);
				}
				
				function fError(oError) {
					that.setBusy(false);
                	var sDetail = $(oError.response.body).find('message').first().text();
                	sap.m.MessageBox.error(sDetail);
				}
				
				function fAfterFunction(that, sTextAreaContent, oApprover) {
					var oCtx = that.getView().getBindingContext("Data");
					var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");

					that.setBusy(true);
					that.getView().getModel().callFunction("/ActionGenericDecision", {
						method: "POST",
						success: fSuccess,
						error: fError,
						urlParameters: {
							FormGuid: sFormGuid,
							Action: 'QUERY',
							Comment: oApprover.OrderNumber+"||"+sTextAreaContent							
						}
					});
				}
				
				this.openQueryCommentaryDialog(this, "title_payment", true, "msg_payment_confirmation1", "placeholder5", fAfterFunction);	
				this.setSelectedApprover();		
			},			
			
			onAction_REPLY: function() {
				var that = this;
				var oViewModel = this.getView().getModel("detailView");
				var i18n = this.getView().getModel("i18n").getResourceBundle();

				function fSuccess(oData, response) {
					var sError = oData.ActionGenericDecision.Error;

					window.setTimeout(()=> {
						that.setBusy(false);
						if (!sError) {
							sap.m.MessageToast.show(i18n.getText("msg_reject_success"));
							that.getRouter().navTo("master");
						} else {
							sap.m.MessageBox.error(sError);						
						}
					}, 2000);
				}
				
				function fError(oError) {
					that.setBusy(false);
                	var sDetail = $(oError.response.body).find('message').first().text();
                	sap.m.MessageBox.error(sDetail);
				}
				
				function fAfterFunction(that, sTextAreaContent) {
					var oCtx = that.getView().getBindingContext("Data");
					var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");

					that.setBusy(true);
					that.getView().getModel().callFunction("/ActionGenericDecision", {
						method: "POST",
						success: fSuccess,
						error: fError,
						urlParameters: {
							FormGuid: sFormGuid,
							Action: 'REPLY',
							Comment: sTextAreaContent
						}
					});
				}
				
				this.openCommentaryDialog(this, "title_approve_request", false, true, "msg_approve_request_confirmation1", "placeholder3", fAfterFunction);
				this.setSelectedApprover();		
			},

		    openCommentaryDialog: function(that, sTitleId, bMandatory, bComment, sQuestion, sPlaceh, fAfterFunction) {
		
		        var i18n = that.getView().getModel("i18n").getResourceBundle();
		        var sTitle = i18n.getText(sTitleId);
		        var sOk = i18n.getText("ok");
		        var sCancel = i18n.getText("cancel");
		        var sPlaceholder = i18n.getText(sPlaceh);
		        var sQuest = i18n.getText(sQuestion);
		
		        var oTextArea = new sap.m.TextArea(//"submitDialogTextarea",
		        {
		          liveChange: function(oEvent) {
		            var sTextAreaContent = oEvent.getParameter('value').trim();
		            var parent = oEvent.getSource().getParent();
		            if (bMandatory){
		              parent.getBeginButton().setEnabled(sTextAreaContent.length > 1); // Je pozadovano zadani alespon 2 znaku
		            }
		            else{
		              parent.getBeginButton().setEnabled(true);
		            }
		          },
		          width: '100%',
		          placeholder: sPlaceholder
		      });
		      var oText = new sap.m.Text(//"submitDialogText",
		      {
		          text: sQuest
		      });
		
		      if (bComment){
		      var dialog = new sap.m.Dialog({
		                title: sTitle,
		                type: "Message",
		                content: [ oText, oTextArea ],
		                beginButton: new sap.m.Button({
		                               text: sOk,
		                               enabled: !bMandatory,
		                               press: function () {
		                                          var sTextAreaContent = oTextArea.getValue();
		                                                  dialog.close();
		                                                  fAfterFunction(that, sTextAreaContent);
		                                          }
		                }),
		                endButton: new sap.m.Button({
		                               text: sCancel,
		                               press: function () {
		                                                  dialog.close();
		                                          }
		                }),
		                afterClose: function() {
		                              dialog.destroy();
		                             }
		        });
		        }else{
		          var dialog = new sap.m.Dialog({
		                title: sTitle,
		                type: "Message",
		                content: [ oText ],
		                beginButton: new sap.m.Button({
		                               text: sOk,
		                               enabled: !bMandatory,
		                               press: function () {
		                                          var sTextAreaContent = oTextArea.getValue();
		                                                  dialog.close();
		                                                  fAfterFunction(that, sTextAreaContent);
		                                          }
		                }),
		                endButton: new sap.m.Button({
		                               text: sCancel,
		                               press: function () {
		                                                  dialog.close();
		                                          }
		                }),
		                afterClose: function() {
		                              dialog.destroy();
		                             }
		        });
		        }
		        dialog.open();
		   },

			openQueryCommentaryDialog: function (that, sTitleId, bMandatory, sQuestion, sPlaceh, fAfterFunction) {

				var i18n = that.getView().getModel("i18n").getResourceBundle();
				var sTitle = i18n.getText(sTitleId);
				var sOk = i18n.getText("ok");
				var sCancel = i18n.getText("cancel");
				var sPlaceholder = i18n.getText(sPlaceh);
				var sQuest = i18n.getText(sQuestion);

				var oTextArea = new sap.m.TextArea({
					liveChange: function (oEvent) {
						var sTextAreaContent = oEvent.getParameter('value').trim();
						var parent = oEvent.getSource().getParent();
						if (bMandatory) {
							parent.getBeginButton().setEnabled(sTextAreaContent.length > 1); // Je pozadovano zadani alespon 2 znaku
						}
						else {
							parent.getBeginButton().setEnabled(true);
						}
					},
					width: '100%',
					placeholder: sPlaceholder
				});

				var oText = new sap.m.Text({
					text: sQuest
				});

				var oSelect = new sap.m.Select({
					width: '100%'
				});

				var oCtx = this.getView().getBindingContext("Data");
				var aApprovers = oCtx.getModel().getProperty(oCtx.getPath() + "/ApproverSet");

				var iLastRound = 0;
				aApprovers.forEach(a => {
					if (iLastRound < a.RoundNumber) iLastRound = a.RoundNumber;
				});

				aApprovers = aApprovers.filter(a => a.RoundNumber === iLastRound && a.Uname);

				aApprovers.forEach(a => {
					oSelect.addItem(new sap.ui.core.Item({
						key: a.OrderNumber,
						text: a.IdPosText + " (" + a.Person + ")"
					}));
				});


				var dialog = new sap.m.Dialog({
					title: sTitle,
					type: "Message",
					content: [oText, oSelect, oTextArea],
					beginButton: new sap.m.Button({
						text: sOk,
						enabled: !bMandatory,
						press: function () {
							var sTextAreaContent = oTextArea.getValue();
							var oApprover = aApprovers.find(a => a.OrderNumber === oSelect.getSelectedKey());
							dialog.close();
							fAfterFunction(that, sTextAreaContent, oApprover);
						}
					}),
					endButton: new sap.m.Button({
						text: sCancel,
						press: function () {
							dialog.close();
						}
					}),
					afterClose: function () {
						dialog.destroy();
					}
				});
				dialog.open();
			},		   
		   
			changeEditing: function() {
				var editable = this.getView().getModel("detailView").getProperty("/editable");
				this.getView().getModel("detailView").setProperty("/editable", !editable);			
			},

			onActionEdit: function() {
				this.changeEditing();
				this._refreshButtons();
			},

			onActionCancelWorkflow: function(){
				var that = this;
				var oViewModel = this.getView().getModel("detailView");
				var i18n = this.getView().getModel("i18n").getResourceBundle();

				function fSuccess(oData, response) {
					var sError = oData.ActionGenericDecision.Error;

					window.setTimeout(()=> {
						that.setBusy(false);
						if (!sError) {
							sap.m.MessageToast.show(i18n.getText("msg_cancel_worflow_success"));
							that.getRouter().navTo("master");
						} else {
							sap.m.MessageBox.error(sError);						
						}
					}, 2000);
				}
				
				function fError(oError) {
					that.setBusy(false);
                	var sDetail = $(oError.response.body).find('message').first().text();
                	sap.m.MessageBox.error(sDetail);
				}
				
				function fAfterFunction(that, sTextAreaContent) {
					var oCtx = that.getView().getBindingContext("Data");
					var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");

					that.setBusy(true);
					that.getView().getModel().callFunction("/ActionGenericDecision", {
						method: "POST",
						success: fSuccess,
						error: fError,
						urlParameters: {
							FormGuid: sFormGuid,
							Action: 'CANCEL_WF',
							Comment: sTextAreaContent							
						}
					});
				}
				
				this.openCommentaryDialog(this, "title_cancel", false, true, "msg_cancel_worflow_confirmation1", "placeholder6", fAfterFunction);
			},		

			onDataTableItemPress: function(oEvent) {
			},

			onActionSave: function() {
				var oCtx = this.getView().getBindingContext("Data");
  				var oBundle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
				//var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");

				FormModel.modifyForm(oCtx.getModel().getProperty( oCtx.getPath()))
					.then(result => {
						sap.m.MessageBox.success(oBundle.getText("changesSaved"));	
						this._refreshView().then(() => {
							var oCtx = this.getView().getBindingContext("Data");					
							var oSelectedItem = oCtx.getModel().getProperty( oCtx.getPath()+ "/FormData");
							var sItem = JSON.stringify(oSelectedItem);
							this.getView().getModel("Data").setProperty("/oldInfo", sItem);
							this.updateSumPolozky();
						});
					})
					.fail(err => console.log(err));
		   	},

			setSelectedApprover: function() {
				var oTable = this.getView().byId("tableApprove");
				var oTableItems = oTable.getItems();
				var oModel = this.getView().getModel("Data");
				var nMaxRound = "00";

				for (var i = 0; i < oTableItems.length; i++) {
					var oCrtx = oTableItems[i].getBindingContext("Data");
				    var oApprover = oModel.getProperty(oCrtx.getPath() + "/");
					if (Number(oApprover.RoundNumber) > Number(nMaxRound) ) {
						nMaxRound = oApprover.RoundNumber; 
					}	
			    }

				for (var i = 0; i < oTableItems.length; i++) {
 					var oCrtx = oTableItems[i].getBindingContext("Data");
					var oApprover = oModel.getProperty(oCrtx.getPath() + "/");
					if (oApprover.Status === "" && oApprover.DateReceived && oApprover.RoundNumber === nMaxRound) {
						oTableItems[i].setHighlight("Success");
						//oTableItems[i].setSelected(true);
						//return;
					} else {
						oTableItems[i].setHighlight("None");
						//oTableItems[i].setSelected(false);
					}
				}
			},

			onActionStartWorkflow: function() {
				var that = this;
				var oViewModel = this.getView().getModel("detailView");
				var oDataModel = this.getView().getModel("Data");
				var i18n = this.getView().getModel("i18n").getResourceBundle();
				var oCtx = this.getView().getBindingContext("Data");

				function fSuccess(oData, response) {
					oViewModel.setProperty("/busy", false);
					var sError = oData.ActionStartWorkflow.Error;
					if (!sError) {
						sap.m.MessageToast.show(i18n.getText("msg_approve_request_success"));
						oViewModel.setProperty("/editable", false);
						that._refreshView();
					} else {
						sap.m.MessageBox.error(sError);						
					}
				}
				
				function fError(oError) {
					oViewModel.setProperty("/busy", false);
                	var sDetail = $(oError.response.body).find('message').first().text();
                	sap.m.MessageBox.error(sDetail);
				}
				
				function fAfterFunction(that, sTextAreaContent) {		
					var oCtx = that.getView().getBindingContext("Data");
					var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");

					oViewModel.setProperty("/busy", true);
					that.getView().getModel().callFunction("/ActionStartWorkflow", {
						method: "POST",
						success: fSuccess,
						error: fError,
						urlParameters: {
							FormGuid: sFormGuid,
							Comment: sTextAreaContent 
						}
					});
				}

				function fOpenCommentary(that) {
					that.openCommentaryDialog(that, "title_approve_request", false, true, "msg_approve_request_confirmation1", "placeholder3", fAfterFunction);						
				}
				
				
				const rb = this.getView().getModel("i18n").getResourceBundle();
				var fCheckForm = function() {
					FormModel.checkForm( oCtx.getModel().getProperty( oCtx.getPath())).then( (oCheckedData) => {
						var aMessages = oCheckedData.MessageSet.results;
						if (aMessages.find(o => o.Type === 'E' || o.Type === 'A' || o.Type === 'X' || o.Type === 'W')) {
							if (!this._messageDialog) {
								this._messageDialog = new MessageDialog(this.getView());
							};
							this._messageDialog.show(aMessages, rb.getText("Input_check")).then(() => {
								fOpenCommentary(this);
							});
						} else {
							fOpenCommentary(this);
						}
					});
				}.bind(this);

				if (this.formChanged()) {
					var oCtx = this.getView().getBindingContext("Data");
					var oNewData = oCtx.getModel().getProperty( oCtx.getPath());
					FormModel.modifyForm(oNewData).then( () => {
						this._refreshView().then(() => {												
							var oSelectedItem = oCtx.getModel().getProperty( oCtx.getPath()+ "/FormData");
							var sItem = JSON.stringify(oSelectedItem);
							this.getView().getModel("Data").setProperty("/oldInfo", sItem);		
							fCheckForm();					
						});						
					});
				} else {
					fCheckForm();
				}


				//this.openCommentaryDialog(this, "title_approve_request", false, true, "msg_approve_request_confirmation1", "placeholder3", fAfterFunction);	
				this.setSelectedApprover();			
			},
			formatPercent: function(currWRBTR) {
				var oCtx = this.getView().getBindingContext("Data");
				if (!oCtx) return 0;

				var sCtx = oCtx.getPath();
				if (!sCtx) return 0;
				
				var totalWRBTR = this.getView().getModel("Data").getProperty(sCtx + "/FormData/WRBTR");
				if (!totalWRBTR || totalWRBTR === 0) return "0.0 %";
				var percent = (100/totalWRBTR) * currWRBTR;
				return (Math.round(percent * 10) / 10).toFixed(1) + " %";
			},

			onActionCheck: function() {
				var oCtx = this.getView().getBindingContext("Data");
				const rb = this.getView().getModel("i18n").getResourceBundle();

				FormModel.checkForm( oCtx.getModel().getProperty( oCtx.getPath())).then( (oCheckedData) => {

					this._refreshViewFromData(oCheckedData);
					if (!this._messageDialog) {
						this._messageDialog = new MessageDialog(this.getView());
					};
					this._messageDialog.show(oCheckedData.MessageSet.results, rb.getText("Input_check"), true);							

				});

			},

			onTypPzSelected: function(oEvent) {
				let index = oEvent.getParameter("selectedIndex");
				let sPath = this.getView().getBindingContext("Data");
				this.getView().getModel("Data").setProperty(sPath+"/FormData/TYP_PZ", index === 0 ? "S" : "M" );
					
				this.getView().getModel("detailView").setProperty("/buttonSaveEnabled", this.formChanged());
			},			

			onInfoChanged: function() {
				this.getView().getModel("detailView").setProperty("/buttonSaveEnabled", this.formChanged());
			},

			formChanged: function() {
				var oldInfo = this.getView().getModel("Data").getProperty("/oldInfo");
				var index = this.getView().getModel("Data").getProperty("/formIndex");
				var oCurrent = this.getView().getModel("Data").getProperty("/Forms/" + index + "/FormData");
				return oldInfo !== JSON.stringify(oCurrent);
			},

			onDataTableSort: function() {
				var pDialog = this._dataTableSortSettingsDialogs;

				if (!this._dataTableSortSettingsDialogs) {
					this._dataTableSortSettingsDialogs = Fragment.load({
						id: this.getView().getId(),
						name: "zwf1.ues1.view.DataTableSortSettingsDialog",
						controller: this
					});
				}
				
				this._dataTableSortSettingsDialogs.then(oDialog => {
					oDialog.open();
				});
			},

			onDataTableSortDialogConfirm: function(oEvent) {
				var oTable = this.byId("DataTable"),
					mParams = oEvent.getParameters(),
					oBinding = oTable.getBinding("items"),
					sPath,
					bDescending,
					aSorters = [];

				oTable.getColumns().forEach(col => {
					col.setSortIndicator(sap.ui.core.SortOrder.None);
				});

				sPath = mParams.sortItem.getKey();

				if (sPath) {
					bDescending = mParams.sortDescending;
					aSorters.push(new Sorter(sPath, bDescending));
					// apply the selected sort and group settings
					oBinding.sort(aSorters);			
					
					if (bDescending) {
						this.byId("dataTableColumn_"+sPath).setSortIndicator(sap.ui.core.SortOrder.Descending);
					} else {
						this.byId("dataTableColumn_"+sPath).setSortIndicator(sap.ui.core.SortOrder.Ascending);
					}
					
				} else {
					oBinding.sort(null);					
				}
				
			},
			
			// mod BMO 15.04.2024 editing "Položky úhrady" table
			onPolozkyUhradyNewRow: function(oEvent) {
				if (!this._editDokladDialog) {
					this._editDokladDialog = new EditDokladDialog();
				}
				console.log(oEvent.getSource().getParent());
				const oTable = oEvent.getSource().getParent().getParent();
				const oBindingCtx = oTable.getBindingContext("Data");
				const oItemsContext = oTable.getBinding("items");
				const oModel = oBindingCtx.getModel();
				const sPath = oBindingCtx.getPath() + "/" + oItemsContext.getPath();
				let aPolozkyUhrady = oModel.getProperty(sPath);
				if (aPolozkyUhrady === null || aPolozkyUhrady === undefined) {
					aPolozkyUhrady = [];
					oModel.setProperty(sPath, aPolozkyUhrady);
					
				}				
				this._editDokladDialog.open(this.getView(), this).then((oData) => {					
					//oData.HKONT = aPolozkyUhrady.length + 1;
					aPolozkyUhrady.push(oData);
					oModel.refresh(true);
					//this._saveForm();					
					this.updateSumPolozky();
				});
				console.log(oModel.getProperty(sPath));

			},
			onPolozkyUhradyEditRow: function(oEvent) {
				const oTable = oEvent.getSource().getParent().getParent();
				const selectedItem = oTable.getSelectedItem();
				const selectedItems = oTable.getSelectedItems();	
							

				if (selectedItems && selectedItems.length>1) {
					MessageBox.alert("Vyberte pouze jeden řádek na úpravu.");
					return;						
				}
				
				if (!selectedItem) {
					MessageBox.alert("Nevybrali jste žádný řádek na úpravu.");
					return;
				}				

				const oContext = selectedItem.getBindingContext("Data");

				/*
				if (oContext.getObject().GENERATED === "X") {
					MessageBox.alert("Ŕádek nelze upravit.");
					return;
				}
				*/

				if (!this._editDokladDialog) {
					this._editDokladDialog = new EditDokladDialog();
				}
			
				this._editDokladDialog.open(this.getView(), this, oContext.getObject()).then((oData) => {
					for (const property in oData) {
						oContext.getModel().setProperty(oContext.getPath()+"/"+property, oData[property]);
					}
					oContext.getModel().refresh(true);	
					this.updateSumPolozky();				
				});
			},
			onPolozkyUhradyCopyRow: function(oEvent) {
				const oTable = oEvent.getSource().getParent().getParent();
				const selectedItems = oTable.getSelectedItems();
				const oItemsContext = oTable.getBinding("items");
				const oModel = oItemsContext.getModel();
				const sItemsPath = this.getView().getBindingContext("Data").getPath() + "/" +oItemsContext.getPath();

				if (selectedItems !== null && selectedItems.length > 0) {
					var array =  oModel.getProperty(sItemsPath);
					selectedItems.forEach(item => {
						var oEntry = item.getBindingContext("Data").getObject();
						if (oEntry.GENERATED !== "X") {
							var oNewEntry = this.deepCopy(oEntry);
							oNewEntry.CISLO_DOKLADU = array.length + 1;
							oNewEntry.LINE_ID = 0;
							array.push(oNewEntry);
						} else {
							MessageBox.alert("Ŕádek nelze kopírovat.");							
						}

					});
					oModel.refresh(true);
					//this._saveForm();
					this.updateSumPolozky();
				} else {
					MessageBox.alert("Nezvolili jste žádný řádek.");
				}			
			},
			onPolozkyUhradyDeleteRow: async function(oEvent) {
				const oTable = oEvent.getSource().getParent().getParent();
				const selectedItems = oTable.getSelectedItems();
				const oItemsContext = oTable.getBinding("items");
				const oModel = oItemsContext.getModel();
				const sItemsPath = this.getView().getBindingContext("Data").getPath() + "/" +oItemsContext.getPath();

				try {
					if (selectedItems !== null && selectedItems.length > 0) {
						for (let i=selectedItems.length-1; i>=0; i--) {
							let selectedItem = selectedItems[i];
							var oItemCtx = selectedItem.getBindingContext("Data");

							var sPath = oItemCtx.getPath();
							var substrIndex = sPath.lastIndexOf("/");
							var index = Number(sPath.substr(substrIndex + 1));
							var array = oModel.getProperty(sItemsPath);

							if (oModel.getProperty(sPath).GENERATED === "X") {
								MessageBox.error("Řádek nemůže být smazán!");
							} else {
								array.splice(index, 1);
							}
						}

						oModel.refresh(true);
						oTable.removeSelections();
						this.updateSumPolozky();
					} else {
						MessageBox.alert("Nezvolili jste žádný řádek.");
					}			
				} catch (oErr) {					
				}
			},

			_deleteDocumentAttachment: async function(oItemCtx) {
				var oViewModel = this.getView().getModel("detailView");
				var oCtx = this.getView().getBindingContext("Data");
				var sFormGuid = oCtx.getModel().getProperty( oCtx.getPath()+"/FormGuid");
				var sFormNumber = oCtx.getModel().getProperty( oCtx.getPath()+"/FormNumber");
				var oDoc = oItemCtx.getModel().getProperty(oItemCtx.getPath());
				var result = new $.Deferred();

				function fSuccess(oData, response) {
					oViewModel.setProperty("/busy", false);
					var sError = oData.ActionDeleteDocFile.Error;
					if (!sError) {
						oDoc.APPLICATION_ID  = null;
						oDoc.FILE_ID  = null;
						oDoc.DOCFILE = null;
						oItemCtx.getModel().refresh(true);
						result.resolve();
					} else {
						sap.m.MessageBox.error(sError);	
						result.reject(sError);
					}
				}
				
				function fError(oError) {
					oViewModel.setProperty("/busy", false);
                	var sDetail = $(oError.response.body).find('message').first().text();
                	sap.m.MessageBox.error(sDetail);
					result.reject(sDetail);
				}

				oViewModel.setProperty("/busy", true);
				this.getView().getModel().callFunction("/ActionDeleteDocFile", {
					method: "POST",
					success: fSuccess,
					error: fError,
					urlParameters: {
						FormGuid: sFormGuid,
						LineId: oDoc.LINE_ID
					}
				});

				return result;
			},

			onPolozkyUhradyTableSort: function() {
				var pDialog = this._PolozkyUhradyTableSortSettingsDialogs;

				if (!this._PolozkyUhradyTableSortSettingsDialogs) {
					this._PolozkyUhradyTableSortSettingsDialogs = Fragment.load({
						id: this.getView().getId(),
						name: "zwf1.ues1.view.DokladyTableSortSettingsDialog",
						controller: this
					});
				}
				
				this._PolozkyUhradyTableSortSettingsDialogs.then(oDialog => {
					oDialog.open();
				});
			},

			onPolozkyUhradyTableSortDialogConfirm: function(oEvent) {
				var oTable = this.byId("PolozkyUhradyTable"),
					mParams = oEvent.getParameters(),
					oBinding = oTable.getBinding("items"),
					sPath,
					bDescending,
					aSorters = [];

				oTable.getColumns().forEach(col => {
					col.setSortIndicator(sap.ui.core.SortOrder.None);
				});

				sPath = mParams.sortItem.getKey();

				if (sPath) {
					bDescending = mParams.sortDescending;
					aSorters.push(new Sorter(sPath, bDescending));
					// apply the selected sort and group settings
					oBinding.sort(aSorters);			
					
					if (bDescending) {
						this.byId("PolozkyUhradyTableColumn_"+sPath.replace("/value","")).setSortIndicator(sap.ui.core.SortOrder.Descending);
					} else {
						this.byId("PolozkyUhradyTableColumn_"+sPath.replace("/value","")).setSortIndicator(sap.ui.core.SortOrder.Ascending);
					}
					
				} else {
					oBinding.sort(null);					
				}
				
			},			
			
			// mod BMO 19.04.2024 editing "Položky zálohy úhrady" table
			onPolozkyZalohyNewRow: function(oEvent) {
				if (!this._EditPolozkyZalohyDialog) {
					this._EditPolozkyZalohyDialog = new EditPolozkyZalohyDialog();
				}
				const oTable = oEvent.getSource().getParent().getParent();
				const oBindingCtx = oTable.getBindingContext("Data");
				const oItemsContext = oTable.getBinding("items");
				const oModel = oBindingCtx.getModel();
				const sPath = oBindingCtx.getPath() + "/" + oItemsContext.getPath();
				let aPolozky = oModel.getProperty(sPath);			

				if (aPolozky === null || aPolozky === undefined) {
					aPolozky = [];
					oModel.setProperty(sPath, aPolozky);
				} else if (aPolozky.length > 0) {
					MessageBox.alert("Rozúčtování pouze pro jednu položku je povoleno.");
					return;				
				}
			
				this._EditPolozkyZalohyDialog.open(this.getView(), this).then((oData) => {
					console.log(oData);
					aPolozky.push(oData);
					oModel.refresh(true);
				});
			},
			onPolozkyZalohyEditRow: function(oEvent) {
				const oTable = oEvent.getSource().getParent().getParent();
				const selectedItem = oTable.getSelectedItem();
				const selectedItems = oTable.getSelectedItems();				

				if (selectedItems && selectedItems.length>1) {
					MessageBox.alert("Vyberte pouze jeden řádek na úpravu.");
					return;						
				}
				
				if (!selectedItem) {
					MessageBox.alert("Nevybrali jste žádný řádek na úpravu.");
					return;
				}				

				const oContext = selectedItem.getBindingContext("Data");

				if (!this._EditPolozkyZalohyDialog) {
					this._EditPolozkyZalohyDialog = new EditPolozkyZalohyDialog();
				}
			
				this._EditPolozkyZalohyDialog.open(this.getView(), this, oContext.getObject()).then((oData) => {
					for (const property in oData) {
						oContext.getModel().setProperty(oContext.getPath()+"/"+property, oData[property]);
					}
					oContext.getModel().refresh(true);					
				});
			},
			onPolozkyZalohyCopyRow: function(oEvent) {
				const oTable = oEvent.getSource().getParent().getParent();
				const selectedItems = oTable.getSelectedItems();
				const oItemsContext = oTable.getBinding("items");
				const oModel = oItemsContext.getModel();
				const sItemsPath = this.getView().getBindingContext("Data").getPath() + "/" +oItemsContext.getPath();

				if (selectedItems !== null && selectedItems.length > 0) {
					var array =  oModel.getProperty(sItemsPath);
					selectedItems.forEach(item => {
						var oEntry = item.getBindingContext("Data").getObject();
						array.push(this.deepCopy(oEntry));
					});
					oModel.refresh(true);

				} else {
					MessageBox.alert("Nezvolili jste žádný řádek.");
				}			
			},	
			onPolozkyZalohyDeleteRow: function(oEvent) {
				const oTable = oEvent.getSource().getParent().getParent();
				const selectedItems = oTable.getSelectedItems();
				const oItemsContext = oTable.getBinding("items");
				const oModel = oItemsContext.getModel();
				const sItemsPath = this.getView().getBindingContext("Data").getPath() + "/" +oItemsContext.getPath();

				if (selectedItems !== null && selectedItems.length > 0) {

					for (let i=selectedItems.length-1; i>=0; i--) {
						let selectedItem = selectedItems[i];
						var sPath = selectedItem.getBindingContext("Data").getPath();
						var substrIndex = sPath.lastIndexOf("/");
						var index = Number(sPath.substr(substrIndex + 1));
						var array = oModel.getProperty(sItemsPath);
						array.splice(index, 1);
						oModel.setProperty(sItemsPath, array);
					}
					oModel.refresh(true);
					oTable.removeSelections();
				} else {
					MessageBox.alert("Nezvolili jste žádný řádek.");
				}			
			},
			onPolozkyTableSort: function() {
				var pDialog = this._polozkyTableSortSettingsDialogs;

				if (!this._polozkyTableSortSettingsDialogs) {
					this._polozkyTableSortSettingsDialogs = Fragment.load({
						id: this.getView().getId(),
						name: "zwf1.ues1.view.PolozkyTableSortSettingsDialog",
						controller: this
					});
				}
				
				this._polozkyTableSortSettingsDialogs.then(oDialog => {
					oDialog.open();
				});
			},
			onPolozkyTableSortDialogConfirm: function(oEvent) {
				var oTable = this.byId("PolozkyZalohyUhradyTable"),
					mParams = oEvent.getParameters(),
					oBinding = oTable.getBinding("items"),
					sPath,
					bDescending,
					aSorters = [];

				oTable.getColumns().forEach(col => {
					col.setSortIndicator(sap.ui.core.SortOrder.None);
				});

				sPath = mParams.sortItem.getKey();

				if (sPath) {
					bDescending = mParams.sortDescending;
					aSorters.push(new Sorter(sPath, bDescending));
					// apply the selected sort and group settings
					oBinding.sort(aSorters);			
					
					if (bDescending) {
						this.byId("polozkyTableColumn_"+sPath.replace("/value","")).setSortIndicator(sap.ui.core.SortOrder.Descending);
					} else {
						this.byId("polozkyTableColumn_"+sPath.replace("/value","")).setSortIndicator(sap.ui.core.SortOrder.Ascending);
					}
					
				} else {
					oBinding.sort(null);					
				}
				
			},

			updateSumPolozky: function() {
				let aPolozky = this.getView().getModel("Data").getProperty(this.getView().getBindingContext("Data").getPath() + "/FormData/POLOZKY");
				let sumPolozkyH = 0;
				let sumPolozkyS = 0;
				if (aPolozky && aPolozky.length) {
					for (let pol of aPolozky) {
						if (pol.GENERATED === "X") {
							sumPolozkyH += Number(pol.WRBTR);
						} else {
							sumPolozkyS += Number(pol.WRBTR);
						}
					}
				}
				this.getView().getModel("detailView").setProperty("/sumPolozkyH", sumPolozkyH);
				this.getView().getModel("detailView").setProperty("/sumPolozkyS", sumPolozkyS);

			},

			onActionCreateSupplierReq: function() {

				let wfSupplierReq = this.getView().getModel("Data").getProperty(this.getView().getBindingContext("Data").getPath() + "/FormData/WF_SUPPLIER_REQ");

				if (Number(wfSupplierReq) > 0) {
					MessageBox.confirm("Již existuje požadavek na založení dodavatele "+ wfSupplierReq +". Skutečně založit nový požadavek?", { 
						actions: [MessageBox.Action.YES, MessageBox.Action.NO],
						onClose: (action) => {
							if (action === MessageBox.Action.YES) {
								this._createSupplierReq();
							}
						}
					});

				} else {
					this._createSupplierReq();
				}

			},

			_createSupplierReq: function() {
				if (!this._CreateSupplierReqDialog) {
					this._CreateSupplierReqDialog = new CreateSupplierReqDialog();
				}			
				this._CreateSupplierReqDialog.open(this.getView(), this).then((oData) => {
					console.log(oData);
					this._refreshView();

				});				
			},
			onBankStatementChange: function(oEvent){
				var oCtx = this.getView().getBindingContext("Data");
				var oModel = oCtx.getModel();
				var sPath = oCtx.getPath();
			
				var isBankStatement = oEvent.getParameter("selected");
				var sBlock = isBankStatement ? "E" : "R";
			
				oModel.setProperty(sPath + "/FormData/PMNT_BLOCK", sBlock);
				oModel.setProperty(sPath + "/FormData/IS_BANK_STATEMENT", isBankStatement);

				if (!isBankStatement) {
					oModel.setProperty(sPath + "/FormData/EMAIL_RECIPIENT", "");
					oModel.setProperty(sPath + "/FormData/EMAIL_RECIPIENT_OSOBA", ""); 
				}
			
				//oModel.refresh(true);
			}			

		});
		
		
	}
	
); 