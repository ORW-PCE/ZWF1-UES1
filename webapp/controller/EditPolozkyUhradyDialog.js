sap.ui.define([
    'sap/ui/base/Object',
    "zwf1/ues1/model/formatter",
	"sap/ui/model/json/JSONModel",
	"zwf1/ues1/controller/SelectSimpleODataDialog",
	"zwf1/ues1/controller/SelectTableODataDialog",
    "zwf1/ues1/model/FormModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"    
], function (BaseObject, formatter, JSONModel, SelectSimpleODataDialog, SelectTableODataDialog, FormModel, Filter, FilterOperator) {
    "use strict";
    return BaseObject.extend("zwf1.ues1.controller.EditPolozkyUhradyDialog", {
        formatter: formatter,

		_getDialog : function () {
			// create dialog lazily
			if (!this._oDialog) {
                // create dialog via fragment factory
                this._sPrefix = Date.now().toString(16); //create unique hex prefix
                this._oDialog = sap.ui.xmlfragment(this.oView.createId(this._sPrefix), "zwf1.ues1.view.EditPolozkyUhradyDialog", this);
			}
			return this._oDialog;
		},        

		open : async function (_oView, _oCallerController, oOrigData) {            
            this.oView = _oView;
            this.oCallerController = _oCallerController;                    
            this._dialogPromise = new $.Deferred();

			//var oViewModel = this.getModel("masterView");

            var oDialog = this._getDialog();
            
			// connect dialog to view (models, lifecycle)
            this.oView.addDependent(oDialog);           

            this.oViewCtx = this.oView.getBindingContext("Data");     
            
            let oDataModel = this.oView.getModel("Data");
            let oData;          

            if (oOrigData) {
                oData = {
                    data: {
                        // DATUM: {
                        //     value: oOrigData.DATUM.value ? new Date(oOrigData.DATUM.value.getTime()) : null,
                        //     type: "sap.ui.model.type.Date"
                        // },
                        HKONT: oOrigData.HKONT,
                        WRBTR: oOrigData.WRBTR,
                        WAERS: oOrigData.WAERS,
                        KOSTL: oOrigData.KOSTL,
                        PSPNR: oOrigData.PSPNR,
                        AUFNR: oOrigData.AUFNR,
                        GSBER: oOrigData.GSBER,
                        SGTXT: oOrigData.SGTXT,
                        LINE_ID: oOrigData.LINE_ID,
                        GENERATED: oOrigData.GENERATED,
                        EBELP: oOrigData.EBELP,
                        ZEKKN: oOrigData.ZEKKN,
                        procento: null

                        // TEXT_DOKLADU: oOrigData.TEXT_DOKLADU,
                        // WRBTR: oOrigData.WRBTR,
                        // WAERS: oOrigData.WAERS
                    },
                    _mode: "edit",
                    maxDate: new Date(),
                    EBELN: oDataModel.getProperty(this.oViewCtx.getPath()+"/FormData/EBELN")
                }
            } else {
                let oUESType = oDataModel.getProperty("/UESTypes").find(t=>t.TypZadosti === oDataModel.getProperty(this.oViewCtx.getPath()+"/FormData/TYP_ZADOSTI"));
                oData = {
                    data: {
                        // DATUM: {
                        //     value: null,
                        //     type: "sap.ui.model.type.Date"
                        // },
                        HKONT: oUESType.HkontS,
                        WRBTR: null,
                        WAERS: null,
                        KOSTL: null,
                        PSPNR: null,
                        AUFNR: null,
                        GSBER: null,
                        SGTXT: null,
                        LINE_ID: null,
                        GENERATED: null,                        
                        EBELP: null,
                        ZEKKN: null,
                        procento: null
                        // TEXT_DOKLADU:null,
                        // WRBTR: 0,
                        // WAERS: oViewCtx.getModel().getProperty( oViewCtx.getPath()+"/FormData/WAERS")
                    },
                    _mode: "create",
                    maxDate: new Date(),
                    EBELN: oDataModel.getProperty(this.oViewCtx.getPath()+"/FormData/EBELN")
                }
            }
            let oModel = new JSONModel(oData);
            if (oData.data.WRBTR) {
                oData.data.procento = (100 / this.getView().getModel("Data").getProperty(this.oViewCtx.getPath() + "/FormData/WRBTR")) * oData.data.WRBTR;
            }
            this.oView.setModel(oModel, "polozkyUhradyEdit");
            oModel.setProperty("/data/WAERS", this.getView().getModel("Data").getProperty(this.oViewCtx.getPath() + "/FormData/WAERS"));

            if (oData.EBELN  && Number(oData.EBELN) > 0) {
                FormModel.getEntitySet("/POItemSet", {
                    filters: [new Filter("Ebeln", FilterOperator.EQ, oData.EBELN)]
                }).then((result) => {
                    let a = [{Ebelp: "00000"}].concat(result.results);
                    oModel.setProperty("/POItems", a);
                });
            }

            if (oData.data.EBELP  && oData.data.EBELP !== "00000") {
                FormModel.getEntitySet("/POItemAssignmentSet", {
                    filters: [new Filter("Ebeln", FilterOperator.EQ, oData.EBELN), 
                              new Filter("Ebelp", FilterOperator.EQ, oData.data.EBELP)  ]
                }).then((result) => {
                    result.results.forEach(a0 => {
                        a0["_Description"] = a0.Zekkn + " - " + a0.Sakto + "/" + a0.Kostl + "/" + a0.PsPosid + "/" + a0.Aufnr + "/" + a0.Gsber;
                    })
                    let a = [{Zekkn: "00", _Description: "* Nové přiřazení"}].concat(result.results);
                    oModel.setProperty("/POItemAssignments", a);
                });                
            }
            
            try {
                oDialog.open();
            } catch (oError) {
                this._dialogPromise.reject(oError);
            }
            
            return this._dialogPromise;        
        },
        
		onCloseDialog : function () {
			var oDialog = this._getDialog();
            oDialog.close();
			this.oView.removeDependent(oDialog);               
            this._dialogPromise.reject();
		},        

        getView : function() {
            return this.oView;
        },

        getCallerController : function() {
            return this.oCallerController;
        },

        getOwnerComponent : function() {
            return this.oCallerController.getOwnerComponent();
        },
		
        byId: function(sId) {
            return this.getView().byId( this._sPrefix + "--" +sId);
        },

		onInputValueLiveChange: function(oEvent) {
            var oInput = oEvent.getSource();
            var oEditModel = this.getView().getModel("polozkyUhradyEdit");
            var nTotalWRBTR = this.getView().getModel("Data").getProperty(this.oViewCtx.getPath() + "/FormData/WRBTR");  
            var sId = oInput.getId();
            if (sId.indexOf("idFragmentInputWRBTR") !== -1) {
                var nCurr = oInput.getValue();
                var nPercent = (100/nTotalWRBTR) * nCurr;
                oEditModel.setProperty("/data/procento", nPercent);
            } else {
                var nCurrPerc = oInput.getValue();
                var nWRBTR = (nTotalWRBTR/100) * nCurrPerc;
                oEditModel.setProperty("/data/WRBTR", nWRBTR);
            }
		},

		onInputValueHelpRequest: function(oEvent) {
			var oSource = oEvent.getSource();
			var oModel = this.getView().getModel("polozkyUhradyEdit");
            
            if (oSource.getId().indexOf("idInputWaers") !== -1) {
				if (!this._selectDialog) {
					this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("Měna"), "WAERS");
				}
			} else if (oSource.getId().indexOf("idInputKOSTL") !== -1) {
                if (!this._selectDialog) {
                    this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("NS"), "KOSTL");
                }
            } else if (oSource.getId().indexOf("idInputPSPNR") !== -1) {
                if (!this._selectDialog) {
                    this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("Prvek"), "PSPNR");
                }
            } else if (oSource.getId().indexOf("idInputAUFNR") !== -1) {
                if (!this._selectDialog) {
                    this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("Zdroj"), "AUFNR");
                }
            } else if (oSource.getId().indexOf("idInputGSBER") !== -1) {
                if (!this._selectDialog) {
                    this._selectDialog = new SelectSimpleODataDialog(this.getView(), rb.getText("Pracovní_úsek"), "GSBER");
                }
            }

			this._selectDialog
				.setMultiSelect(false)
				.select()
				.done(oSelection => {  
					if (oSource.getId().indexOf("idInputWaers") !== -1) {
						oModel.setProperty( "/data/WAERS", oSelection.Value);
					} else if (oSource.getId().indexOf("idInputKOSTL") !== -1) {
                        oModel.setProperty("/data/KOSTL", oSelection.Value);
                        oModel.setProperty("/data/GSBER", oSelection.Param1);
                    } else if (oSource.getId().indexOf("idInputPSPNR") !== -1) {
                        oModel.setProperty("/data/PSPNR", oSelection.Title);
                        oModel.setProperty("/data/GSBER", oSelection.Param1);                        
                    } else if (oSource.getId().indexOf("idInputAUFNR") !== -1) {                        
                        oModel.setProperty("/data/AUFNR", oSelection.Value);
                    } else if (oSource.getId().indexOf("idInputGSBER") !== -1) {
                        oModel.setProperty("/data/GSBER", oSelection.Value);                        
                    }
				 })
				.always(() => {
					this._selectDialog.destroy();
					delete this._selectDialog;                    
				});             	
		},

		onInputValueChanged: function(oEvent) {
		},

		onInputValueSubmit: function(oEvent) {

		},

        onEbelpChanged: function(oEvent) {
            let oModel = this.oView.getModel("polozkyUhradyEdit");
            FormModel.getEntitySet("/POItemAssignmentSet", {
                filters: [new Filter("Ebeln", FilterOperator.EQ, oModel.getProperty("/EBELN")), 
                          new Filter("Ebelp", FilterOperator.EQ, oModel.getProperty("/data/EBELP"))  ]
            }).then((result) => {
                result.results.forEach(a0 => {
                    a0["_Description"] = a0.Zekkn + " - " + a0.Sakto + "/" + a0.Kostl + "/" + a0.PsPosid + "/" + a0.Aufnr + "/" + a0.Gsber;
                })
                let a = [{Zekkn: "00", _Description: "* Nové přiřazení"}].concat(result.results);
                oModel.setProperty("/POItemAssignments", a);
            });
        },

        onZekknChanged: function(oEvent) {
            let oModel = this.oView.getModel("polozkyUhradyEdit");
            
            let zekkn = oModel.getProperty("/data/ZEKKN");
            if (Number(zekkn)) {
                let assignments = oModel.getProperty("/POItemAssignments");
                if (assignments) {
                    let assignment = assignments.find(a => a.Zekkn === zekkn);
                    if (assignment) {
                        oModel.setProperty("/data/KOSTL", assignment.Kostl);
                        oModel.setProperty("/data/HKONT", assignment.Sakto);
                        oModel.setProperty("/data/GSBER", assignment.Gsber);
                        oModel.setProperty("/data/AUFNR", assignment.Aufnr);
                        oModel.setProperty("/data/PSPNR", assignment.PsPosid);
                    }
                }
            }
        },

        onAcceptDialog: function(oEvent) {
            let oModel = this.getView().getModel("polozkyUhradyEdit");
            let oData = oModel.getData();
            
			var oDialog = this._getDialog();
            oDialog.close();
			this.oView.removeDependent(oDialog);     

            this._dialogPromise.resolve(oData.data);
        }

    })
});
